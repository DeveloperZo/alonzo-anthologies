"""Memory service: a thin HTTP layer over Cognee, one dataset per bot. Bound to 127.0.0.1."""
import settings  # must come first: sets Cognee env before import
import asyncio
import json
import re
import time
import hmac
from datetime import datetime, timezone
from uuid import UUID

import cognee
from cognee import SearchType
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

settings.apply(cognee)

BOT_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,47}$")
SEARCH_TYPES = {
    "CHUNKS": SearchType.CHUNKS,                    # raw stored passages, no LLM call
    "SUMMARIES": SearchType.SUMMARIES,
    "GRAPH_COMPLETION": SearchType.GRAPH_COMPLETION,  # LLM answer over the knowledge graph
    "RAG_COMPLETION": SearchType.RAG_COMPLETION,
}
SOURCES = settings.DATA / "sources.json"   # data_id -> {bot, source, text, created}
WRITE_LOCK = asyncio.Lock()                # Cognee's local stores are single-writer

from contextlib import asynccontextmanager


@asynccontextmanager
async def lifespan(_):
    from cognee.modules.engine.operations.setup import setup
    await setup()          # creates the relational DB on first run
    await get_user()       # creates the default user
    yield


app = FastAPI(title="memory", docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)


@app.middleware("http")
async def guard(request: Request, call_next):
    host = (request.headers.get("host") or "").lower()
    ok_hosts = {f"127.0.0.1:{settings.PORT}", f"localhost:{settings.PORT}", "127.0.0.1", "localhost"}
    if host not in ok_hosts:
        return JSONResponse({"error": "bad_host"}, status_code=403)
    if request.url.path != "/health":
        key = request.headers.get("x-api-key") or request.headers.get("authorization", "").removeprefix("Bearer ").strip()
        if not key or not hmac.compare_digest(key.encode(), settings.API_KEY.encode()):
            return JSONResponse({"error": "unauthorized"}, status_code=401)
    return await call_next(request)


def ds_name(bot: str) -> str:
    if not BOT_RE.match(bot or ""):
        raise HTTPException(400, "bot must match ^[a-z0-9][a-z0-9_-]{0,47}$")
    return "bot_" + bot


def load_sources() -> dict:
    return json.loads(SOURCES.read_text(encoding="utf-8")) if SOURCES.exists() else {}


def save_sources(d: dict):
    SOURCES.write_text(json.dumps(d, indent=1), encoding="utf-8")


async def get_user():
    from cognee.modules.users.methods import get_default_user
    return await get_default_user()


async def find_dataset(name: str):
    user = await get_user()
    for d in await cognee.datasets.list_datasets(user=user):
        if d.name == name:
            return user, d
    return user, None


def normalize(item):
    if isinstance(item, dict):
        return {"text": item.get("text"), "id": item.get("id"), "document_id": item.get("document_id"),
                "document_name": item.get("document_name")} if "text" in item else item
    return {"answer": item if isinstance(item, str) else str(item)}


async def graph_counts(user, dataset) -> dict:
    from cognee.context_global_variables import set_database_global_context_variables
    from cognee.infrastructure.databases.graph import get_graph_engine
    await set_database_global_context_variables(dataset.id, user.id)
    nodes, edges = await (await get_graph_engine()).get_graph_data()
    entities = [n[1].get("name") for n in nodes if n[1].get("type") == "Entity"]
    return {"nodes": len(nodes), "edges": len(edges), "entities": len(entities)}


class AddReq(BaseModel):
    bot: str
    text: str = Field(min_length=1, max_length=20000)
    source: str = Field(default="api", max_length=200)


class BotReq(BaseModel):
    bot: str


class SearchReq(BaseModel):
    bot: str
    query: str = Field(min_length=1, max_length=2000)
    type: str = "CHUNKS"
    top_k: int = Field(default=5, ge=1, le=50)


class ForgetReq(BaseModel):
    bot: str
    id: str | None = None
    all: bool = False


@app.get("/health")
async def health():
    return {"ok": True, "cognee_version": cognee.get_cognee_version() if hasattr(cognee, "get_cognee_version") else None,
            "llm_model": settings.LLM_MODEL, "extraction_model": settings.EXTRACT_MODEL,
            "embedding_model": settings.s("MEMORY_EMBED_MODEL", "nomic-embed-text:latest"),
            "data_dir": str(settings.REAL_DATA)}


@app.post("/v1/add")
async def add(r: AddReq):
    ds = ds_name(r.bot)
    async with WRITE_LOCK:
        t = time.time()
        res = await cognee.add(r.text, dataset_name=ds, user=await get_user())
        info = res.data_ingestion_info or []
        if not info:
            raise HTTPException(500, "cognee returned no ingestion info")
        did = str(info[0]["data_id"])
        src = load_sources()
        src[did] = {"bot": r.bot, "source": r.source, "text": r.text,
                    "created": datetime.now(timezone.utc).isoformat()}
        save_sources(src)
    return {"ok": True, "id": did, "bot": r.bot, "cognified": False, "ms": int((time.time() - t) * 1000)}


@app.post("/v1/cognify")
async def cognify(r: BotReq):
    ds = ds_name(r.bot)
    async with WRITE_LOCK:
        user, dataset = await find_dataset(ds)
        if dataset is None:
            return {"ok": True, "bot": r.bot, "note": "nothing to cognify"}
        t = time.time()
        # GPU queue (ops\gpuq.py): cognify makes many home-model calls, so it takes one heavy ticket for the whole run.
        # shortcut: per cognify, not per call (the calls are inside Cognee). Fails open if gpuq is missing.
        gate = None
        try:
            import sys
            from pathlib import Path
            sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "ops"))
            import gpuq
            gate = await asyncio.to_thread(gpuq.acquire, "cognee-cognify", True)
        except Exception:
            gate = None
        try:
            res = await cognee.cognify(datasets=[ds], user=user)
        finally:
            if gate:
                gpuq.release(gate)
        status = {str(k): type(v).__name__ for k, v in (res or {}).items()}
        counts = await graph_counts(user, dataset)
    failed = [v for v in status.values() if "Completed" not in v]
    if failed:
        raise HTTPException(500, f"cognify did not complete: {status}")
    return {"ok": True, "bot": r.bot, "graph": counts, "ms": int((time.time() - t) * 1000)}


@app.post("/v1/search")
async def search(r: SearchReq):
    ds = ds_name(r.bot)
    st = SEARCH_TYPES.get(r.type.upper())
    if st is None:
        raise HTTPException(400, f"type must be one of {sorted(SEARCH_TYPES)}")
    user, dataset = await find_dataset(ds)
    if dataset is None:
        return {"ok": True, "bot": r.bot, "type": r.type.upper(), "results": []}
    t = time.time()
    try:
        raw = await cognee.search(r.query, query_type=st, datasets=[ds], user=user, top_k=r.top_k)
    except Exception as e:  # cognee raises when a dataset has no cognified memory yet
        name = type(e).__name__
        if "NoData" in name or "NotFound" in name or "Empty" in name:
            return {"ok": True, "bot": r.bot, "type": r.type.upper(), "results": [], "note": name}
        raise HTTPException(500, f"{name}: {e}")
    results = []
    for entry in raw or []:
        # Defence in depth: only keep results Cognee attributes to THIS bot's dataset.
        if isinstance(entry, dict) and entry.get("dataset_name") not in (None, ds):
            continue
        sr = entry.get("search_result") if isinstance(entry, dict) else entry
        for item in (sr if isinstance(sr, list) else [sr]):
            if isinstance(item, list):
                results += [normalize(i) for i in item]
            elif item is not None:
                results.append(normalize(item))
    return {"ok": True, "bot": r.bot, "type": r.type.upper(), "results": results, "ms": int((time.time() - t) * 1000)}


@app.get("/v1/list")
async def list_items(bot: str):
    ds = ds_name(bot)
    user, dataset = await find_dataset(ds)
    if dataset is None:
        return {"ok": True, "bot": bot, "items": []}
    src = load_sources()
    items = []
    for d in await cognee.datasets.list_data(dataset.id, user=user):
        meta = src.get(str(d.id), {})
        items.append({"id": str(d.id), "source": meta.get("source"), "text": meta.get("text"),
                      "created": meta.get("created")})
    graph = await graph_counts(user, dataset)
    return {"ok": True, "bot": bot, "items": items, "graph": graph}


@app.post("/v1/forget")
async def forget(r: ForgetReq):
    ds = ds_name(r.bot)
    if not r.all and not r.id:
        raise HTTPException(400, "give id or all=true")
    async with WRITE_LOCK:
        user, dataset = await find_dataset(ds)
        if dataset is None:
            return {"ok": True, "bot": r.bot, "removed": 0}
        src = load_sources()
        if r.all:
            ids = [k for k, v in src.items() if v.get("bot") == r.bot]
            await cognee.forget(dataset_id=dataset.id, user=user)
        else:
            try:
                did = UUID(r.id)
            except ValueError:
                raise HTTPException(400, "id must be a UUID")
            if src.get(r.id, {}).get("bot") != r.bot:
                raise HTTPException(404, "no such item for this bot")
            ids = [r.id]
            await cognee.forget(data_id=did, dataset_id=dataset.id, user=user)
        for i in ids:
            src.pop(i, None)
        save_sources(src)
    return {"ok": True, "bot": r.bot, "removed": len(ids)}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host=settings.HOST, port=settings.PORT, log_level="info")

