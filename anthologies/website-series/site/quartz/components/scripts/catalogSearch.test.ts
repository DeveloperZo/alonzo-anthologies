import test, { describe } from "node:test"
import assert from "node:assert"
import fs from "node:fs"
import path from "node:path"
import { courseSearch, oneTypo, stem } from "./catalogSearch"
import { CatalogSubject } from "../../util/catalog"

const extras = JSON.parse(
  fs.readFileSync(path.resolve("..", "..", "learning-series", "catalog.json"), "utf8"),
)
const course = (id: string, title: string, lessons: string[] = []) => ({
  id,
  number: id.slice(-3),
  title,
  hook: "",
  rest: "",
  lessons,
  words: extras.searchWords[id],
})
const subject = (name: string, courses: CatalogSubject["courses"]): CatalogSubject => ({
  slug: name,
  name,
  intro: "",
  about: "",
  color: "",
  courses,
})
const search = courseSearch([
  subject("Communication", [
    course("COMM-101", "Speaking to a room"),
    course("COMM-102", "Listening and one-to-one conversation", ["Giving feedback that helps"]),
    course("COMM-104", "Explaining complex things"),
    course("COMM-105", "Groups and high stakes"),
  ]),
  subject("Project management", [course("PMO-101", "Estimating and scheduling")]),
  subject("Learning", [course("LEARN-103", "Checking what you're told")]),
])
const ids = (q: string) => search(q).map((h) => h.course.id)

describe("course search", () => {
  test("finds other forms of a word", () => {
    assert.deepStrictEqual(ids("estimation"), ["PMO-101"])
    assert.ok(ids("presentations").includes("COMM-101"))
    assert.strictEqual(stem("fallacies"), stem("fallacy"))
  })
  test("finds everyday words that the page doesn't use", () => {
    assert.deepStrictEqual(ids("deadline"), ["PMO-101"])
    assert.deepStrictEqual(ids("fake news"), ["LEARN-103"])
  })
  test("takes one typo", () => {
    assert.deepStrictEqual(ids("dedline"), ["PMO-101"])
    assert.ok(oneTypo("form", "from"))
    assert.ok(!oneTypo("risk", "disc"))
  })
  test("doesn't match inside words", () => assert.deepStrictEqual(ids("AI"), ["LEARN-103"]))
  test("reads a sentence", () => {
    assert.ok(ids("giving feedback to my team").includes("COMM-102"))
    assert.ok(ids("how to give a presentation").includes("COMM-101"))
  })
  test("names the lessons that match", () =>
    assert.deepStrictEqual(search("feedback")[0].lessons, [0]))
  test("says when there's nothing", () => assert.deepStrictEqual(ids("zzz"), []))
})
