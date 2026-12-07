import settings, asyncio, time
import cognee
settings.apply(cognee)


async def main():
    t = time.time()
    r = await cognee.add("Bot Alpha's favorite color is teal. Alpha's dog is named Biscuit.", dataset_name="bot_alpha")
    print("ADD", type(r), r, time.time() - t)
    t = time.time()
    r = await cognee.cognify(datasets=["bot_alpha"])
    print("COGNIFY", r, time.time() - t)
    r = await cognee.search("What is the dog's name?", query_type=cognee.SearchType.CHUNKS, datasets=["bot_alpha"])
    print("SEARCH", r)
    print(await cognee.datasets.list_datasets())

asyncio.run(main())
