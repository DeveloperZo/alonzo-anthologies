import settings, asyncio, time
import cognee
settings.apply(cognee)
from cognee.modules.users.methods import get_default_user
from cognee.context_global_variables import set_database_global_context_variables
from cognee.infrastructure.databases.graph import get_graph_engine


async def main():
    u = await get_default_user()
    ds = await cognee.datasets.list_datasets(user=u)
    print("DS", [(d.name, d.id) for d in ds])
    await set_database_global_context_variables(ds[0].id, u.id)
    g = await get_graph_engine()
    nodes, edges = await g.get_graph_data()
    print("NODES", len(nodes), [n[1].get("name") or n[1].get("type") for n in nodes][:30])
    print("EDGES", len(edges))
    for q in ("What is the dog's name?", "What is Alpha's favorite color?"):
        t = time.time()
        r = await cognee.search(q, query_type=cognee.SearchType.GRAPH_COMPLETION, datasets=[ds[0].name], user=u)
        print("GC", q, "->", [x.get("search_result") for x in r], round(time.time() - t, 1))

asyncio.run(main())
