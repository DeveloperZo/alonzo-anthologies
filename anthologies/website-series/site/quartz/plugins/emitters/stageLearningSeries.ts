import path from "path"
import fs from "fs"
import { styleText } from "util"
import { QuartzEmitterPlugin } from "../types"
import { BuildCtx } from "../../util/ctx"
import { FilePath, joinSegments } from "../../util/path"

/** Every course folder (`<SUBJECT>-<number>` with an `index.html`) goes on the site, so adding a course needs no edit here. */
const isCourse = (root: string, name: string): boolean =>
  /^[A-Z]+-\d{3}$/.test(name) && fs.existsSync(path.join(root, name, "index.html"))

/** Repo-local: copy each self-contained course page to `public/learning-series/<COURSE>/index.html`. */
async function* stageCourses({ argv }: BuildCtx): AsyncGenerator<FilePath> {
  const root = path.resolve(process.cwd(), "..", "..", "learning-series")
  const courses = (await fs.promises.readdir(root)).filter((name) => isCourse(root, name)).sort()
  for (const course of courses) {
    const dest = joinSegments(argv.output, "learning-series", course, "index.html") as FilePath
    await fs.promises.mkdir(path.dirname(dest), { recursive: true })
    await fs.promises.copyFile(path.join(root, course, "index.html"), dest)
    yield dest
  }
  console.log(styleText("green", `[StageLearningSeries] staged ${courses.join(", ")}`))
}

export const StageLearningSeries: QuartzEmitterPlugin = () => ({
  name: "StageLearningSeries",
  async *emit(ctx) {
    yield* stageCourses(ctx)
  },
  async *partialEmit(ctx) {
    yield* stageCourses(ctx)
  },
})
