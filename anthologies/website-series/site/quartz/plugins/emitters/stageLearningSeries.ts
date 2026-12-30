import path from "path"
import fs from "fs"
import { styleText } from "util"
import { QuartzEmitterPlugin } from "../types"
import { BuildCtx } from "../../util/ctx"
import { FilePath, joinSegments } from "../../util/path"

/** The courses that go on the site. A course folder that isn't listed here stays unpublished. */
const COURSES = ["LOGIC-099", "LOGIC-100", "ARCH-100"]

/** Repo-local: copy each self-contained course page to `public/learning-series/<COURSE>/index.html`. */
async function* stageCourses({ argv }: BuildCtx): AsyncGenerator<FilePath> {
  const root = path.resolve(process.cwd(), "..", "..", "learning-series")
  for (const course of COURSES) {
    const dest = joinSegments(argv.output, "learning-series", course, "index.html") as FilePath
    await fs.promises.mkdir(path.dirname(dest), { recursive: true })
    await fs.promises.copyFile(path.join(root, course, "index.html"), dest)
    yield dest
  }
  console.log(styleText("green", `[StageLearningSeries] staged ${COURSES.join(", ")}`))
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
