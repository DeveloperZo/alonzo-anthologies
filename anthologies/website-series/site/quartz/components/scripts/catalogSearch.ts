import { CatalogCourse, CatalogSubject } from "../../util/catalog"

export interface Hit {
  course: CatalogCourse
  subject: CatalogSubject
  /** Positions of the lessons whose names match. */
  lessons: number[]
}

const STOP = new Set(
  (
    "a an the to of for and or in on my our your i we you it is are be do does how what when why who " +
    "with that this have has can should need want get give giving about at from"
  ).split(" "),
)
const ENDINGS = "ations ation ating ates ated ate ings ing ions ion ers ed es e".split(" ")

const wordsIn = (s: string): string[] =>
  s
    .toLowerCase()
    .replace(/['’]/g, "")
    .match(/[a-z0-9]+/g) ?? []

/** Drops common English endings, so that "estimation" meets "estimating". */
export function stem(word: string): string {
  let w = word.replace(/ies$/, "y")
  if (!/(ss|us|is)$/.test(w)) w = w.replace(/s$/, "")
  const end = ENDINGS.find((e) => w.endsWith(e) && w.length - e.length >= 4)
  return end ? w.slice(0, -end.length) : w
}

/** One letter wrong, missing, extra or swapped with its neighbor. */
export function oneTypo(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  )
}

interface Field {
  words: { word: string; stem: string }[]
  weight: number
}

const field = (s: string, weight: number): Field => ({
  words: wordsIn(s).map((word) => ({ word, stem: stem(word) })),
  weight,
})

const matches = (f: Field, q: string, typos: boolean) =>
  f.words.some((w) => {
    if (q.length < 3) return w.word === q
    if (w.word === q || w.stem === stem(q)) return true
    if (q.length > 3 && w.word.startsWith(q)) return true
    return typos && q.length > 4 && oneTypo(w.word, q)
  })

const LESSON_WEIGHT = 4

/** Best matches first. Falls back to courses that match some of the words, then to spelling one letter off. */
export function courseSearch(subjects: CatalogSubject[]): (query: string) => Hit[] {
  const index = subjects.flatMap((subject) =>
    subject.courses.map((course) => ({
      course,
      subject,
      fields: [
        field(`${course.title} ${course.id}`, 6),
        field(course.words, 5),
        field(subject.name, 3),
        field(`${course.hook} ${course.rest}`, 2),
      ],
      lessonFields: course.lessons.map((l) => field(l, LESSON_WEIGHT)),
    })),
  )

  const look = (query: string[], typos: boolean) => {
    const found = index.map(({ course, subject, fields, lessonFields }) => {
      let score = 0
      let matched = 0
      const lessons = new Set<number>()
      for (const q of query) {
        let best = 0
        for (const f of fields) if (matches(f, q, typos)) best = Math.max(best, f.weight)
        lessonFields.forEach((f, i) => {
          if (!matches(f, q, typos)) return
          best = Math.max(best, f.weight)
          lessons.add(i)
        })
        if (best) matched++
        score += best
      }
      return { course, subject, lessons: [...lessons].sort((a, b) => a - b), score, matched }
    })
    const full = found.filter((f) => f.matched === query.length)
    const good = query.length < 2 || full.some((f) => f.score >= LESSON_WEIGHT * query.length)
    return (good ? full : found.filter((f) => f.score >= LESSON_WEIGHT)).sort(
      (a, b) => b.score - a.score,
    )
  }

  return (text) => {
    const all = wordsIn(text)
    const telling = all.filter((w) => !STOP.has(w))
    const query = telling.length ? telling : all
    if (!query.length) return []
    const exact = look(query, false)
    return exact.length ? exact : look(query, true)
  }
}
