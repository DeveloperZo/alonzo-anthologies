"""Settings -> Cognee env. Import this BEFORE importing cognee."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ENV_FILE = ROOT / ".env"
if ENV_FILE.exists():
    for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip())


def s(name, default):
    return os.environ.get(name, default)


HOST = s("MEMORY_HOST", "127.0.0.1")
PORT = int(s("MEMORY_PORT", "4477"))
API_KEY = s("MEMORY_API_KEY", "dev-memory-key-change-me")
REAL_DATA = Path(s("MEMORY_DATA_DIR", str(ROOT / "data")))
REAL_DATA.mkdir(parents=True, exist_ok=True)
DATA = REAL_DATA


def _short_drive():
    """Windows MAX_PATH: LanceDB writes paths ~275 chars deep under the repo path and fails
    ("failed to persist temp file", os error 3). Map the data folder to a short drive letter with
    `subst` (per-user, no admin, nothing written outside memory/). Same files, shorter path."""
    import subprocess
    drive = s("MEMORY_SUBST_DRIVE", "M:")
    out = subprocess.run(["subst"], capture_output=True, text=True).stdout
    mapped = [l for l in out.splitlines() if l.upper().startswith(drive.upper())]
    if not mapped:
        r = subprocess.run(["subst", drive, str(REAL_DATA)], capture_output=True, text=True)
        if r.returncode != 0:
            print("WARN subst failed:", r.stderr or r.stdout)
            return REAL_DATA
    elif str(REAL_DATA).lower() not in mapped[0].lower():
        print("WARN", drive, "already maps elsewhere:", mapped[0])
        return REAL_DATA
    return Path(drive + "\\")


if os.name == "nt" and len(str(REAL_DATA)) > 40:
    DATA = _short_drive()

LLM_MODEL = s("MEMORY_LLM_MODEL", "habaneropowder")
LLM_ENDPOINT = s("MEMORY_LLM_ENDPOINT", "http://127.0.0.1:11434/v1")
EXTRACT_MODEL = s("MEMORY_EXTRACT_MODEL", "gpt-oss:20b")

for sub in ("cognee_system", "cognee_files", "logs"):
    (DATA / sub).mkdir(parents=True, exist_ok=True)

env = {
    "LLM_PROVIDER": "custom",
    "LLM_MODEL": "openai/" + LLM_MODEL,
    "LLM_ENDPOINT": LLM_ENDPOINT,
    "LLM_API_KEY": s("MEMORY_LLM_API_KEY", "ollama"),
    # Graph extraction stage routed separately: habaneropowder (9B Q2) returned 0 entities.
    "LLM_EXTRACTION_PROVIDER": "custom",
    "LLM_EXTRACTION_MODEL": "openai/" + s("MEMORY_EXTRACT_MODEL", "gpt-oss:20b"),
    "LLM_EXTRACTION_ENDPOINT": s("MEMORY_EXTRACT_ENDPOINT", LLM_ENDPOINT),
    "LLM_EXTRACTION_API_KEY": s("MEMORY_LLM_API_KEY", "ollama"),
    "EMBEDDING_PROVIDER": "ollama",
    "EMBEDDING_MODEL": s("MEMORY_EMBED_MODEL", "nomic-embed-text:latest"),
    "EMBEDDING_ENDPOINT": s("MEMORY_EMBED_ENDPOINT", "http://127.0.0.1:11434/api/embed"),
    "EMBEDDING_DIMENSIONS": s("MEMORY_EMBED_DIMS", "768"),
    "HUGGINGFACE_TOKENIZER": "nomic-ai/nomic-embed-text-v1.5",
    "EMBEDDING_BATCH_SIZE": "5",
    "SYSTEM_ROOT_DIRECTORY": str(DATA / "cognee_system"),
    "DATA_ROOT_DIRECTORY": str(DATA / "cognee_files"),
    "COGNEE_LOGS_DIR": str(DATA / "logs"),
    "ENABLE_BACKEND_ACCESS_CONTROL": "true",  # per-dataset graph+vector files = real isolation
    "COGNEE_SKIP_CONNECTION_TEST": "true",
    "TELEMETRY_DISABLED": "1",
    "ANONYMIZED_TELEMETRY": "false",
    "HF_HUB_DISABLE_TELEMETRY": "1",
}
for k, v in env.items():
    os.environ[k] = v


def apply(cognee):
    "Cognee canonicalizes env paths (resolving the subst drive back to the long path), setters do not."
    cognee.config.system_root_directory((DATA / 'cognee_system').as_posix())
    cognee.config.data_root_directory((DATA / 'cognee_files').as_posix())


