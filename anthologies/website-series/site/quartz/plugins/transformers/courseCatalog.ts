import fs from "fs"
import path from "path"
import { Element, ElementContent, Root } from "hast"
import { toString } from "hast-util-to-string"
import { QuartzTransformerPlugin } from "../types"
import { Catalog, CatalogCourse, CatalogSubject } from "../../util/catalog"

/** Hand-written extras in `learning-series/catalog.json`: colors, search words and situations. */
interface Extras {
  subjects: Record<string, { color: string; about: string }>
  searchWords: Record<string, string>
  situations: Catalog["situations"]
}

const seriesRoot = () => path.resolve(process.cwd(), "..", "..", "learning-series")

/** Whole sentences up to about 40 characters, leaving out the one that counts the lessons. */
function splitDescription(text: string): { hook: string; rest: string } {
  let hook = ""
  for (const sentence of text.match(/[^.?!]+[.?!]+["”]?\s*/g) ?? [text]) {
    if (hook.length >= 38 || (hook && /\blessons?\b/i.test(sentence))) break
    hook += sentence
  }
  return { hook: hook.trim(), rest: text.slice(hook.length).trim() }
}

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")

/** Lesson names, from the `<h1>` of each lesson in the course page. */
function readLessons(id: string): string[] {
  const page = path.join(seriesRoot(), id, "index.html")
  if (!fs.existsSync(page)) return []
  const html = fs.readFileSync(page, "utf8")
  const found = html.matchAll(/<section[^>]*id="v-lesson-(\d+)"[^>]*>\s*<h1[^>]*>(.*?)<\/h1>/gs)
  return [...found]
    .sort((a, b) => Number(a[1]) - Number(b[1]))
    .map((m) => decode(m[2]).replace(/^Lesson \d+:\s*/, ""))
}

function readSubjects(nodes: ElementContent[], extras: Extras): CatalogSubject[] {
  const subjects: CatalogSubject[] = []
  let course: (CatalogCourse & { text: string }) | undefined
  for (const node of nodes) {
    if (node.type !== "element") continue
    const text = toString(node).trim()
    const subject = subjects.at(-1)
    if (node.tagName === "h2") {
      const slug = String(node.properties.id ?? "")
      subjects.push({ slug, name: text, intro: "", about: "", color: "#3A5498", courses: [] })
      course = undefined
    } else if (node.tagName === "h3" && subject) {
      const m = text.match(/^([A-Z]+)-(\d{3}): (.+)$/)
      if (!m) throw new Error(`[CourseCatalog] not a course heading: "${text}"`)
      const id = `${m[1]}-${m[2]}`
      Object.assign(subject, extras.subjects[m[1]])
      const lessons = readLessons(id)
      const words = extras.searchWords[id] ?? ""
      if (!lessons.length) console.warn(`[CourseCatalog] no lessons found for ${id}`)
      course = { id, number: m[2], title: m[3], hook: "", rest: "", lessons, words, text: "" }
      subject.courses.push(course)
    } else if (node.tagName === "p" && course) {
      course.text = `${course.text} ${text}`.trim()
      Object.assign(course, splitDescription(course.text))
      course.first = course.text.match(/Take ([A-Z]+-\d{3}) first/)?.[1]
    } else if (node.tagName === "p" && subject) {
      subject.intro = `${subject.intro} ${text}`.trim()
    }
  }
  return subjects.map((s) => ({
    ...s,
    courses: s.courses.map((c) => ({ ...c, text: undefined })),
  }))
}

/**
 * Repo-local: on /learning-series/, wraps the course list in `#catalog` and adds the same courses as data.
 * `catalog.inline.ts` draws the books from it. Without scripts, the plain list stays.
 */
export const CourseCatalog: QuartzTransformerPlugin = () => ({
  name: "CourseCatalog",
  htmlPlugins() {
    return [
      () => (tree: Root, file) => {
        if (file.data.slug !== "learning-series/index") return
        const extras: Extras = JSON.parse(
          fs.readFileSync(path.join(seriesRoot(), "catalog.json"), "utf8"),
        )
        const start = tree.children.findIndex((n) => n.type === "element" && n.tagName === "h2")
        if (start < 0) return
        const list = tree.children.slice(start) as ElementContent[]
        const catalog: Catalog = {
          subjects: readSubjects(list, extras),
          situations: extras.situations,
        }
        const ids = new Set(catalog.subjects.flatMap((s) => s.courses.map((c) => c.id)))
        for (const { id } of catalog.situations.flatMap((s) => s.courses)) {
          if (!ids.has(id))
            throw new Error(`[CourseCatalog] catalog.json names ${id}, which isn't listed`)
        }
        const box: Element = {
          type: "element",
          tagName: "div",
          properties: { id: "catalog", "data-catalog": JSON.stringify(catalog) },
          children: list,
        }
        tree.children = [...tree.children.slice(0, start), box]
      },
    ]
  },
})
