import { Catalog, CatalogCourse, CatalogSubject } from "../../util/catalog"
import { escapeHTML } from "../../util/escape"
import { courseSearch, Hit } from "./catalogSearch"

const WORK = "work"
/** Same width as the container query in catalog.scss: below it, a book opens underneath itself. */
const NARROW = 760
/** How far each book sits from the edge of the pile, in px. */
const OFFSETS = [0, 16, 6, 22, 10, 2, 14]

const text = (s: string) => escapeHTML(s.replace(/'/g, "’"))
const count = (n: number, one: string) => `${n} ${n === 1 ? one : one + "s"}`
const link = (c: CatalogCourse, label: string, lesson?: number) =>
  `<a href="/learning-series/${c.id}/${lesson ? "#lesson-" + lesson : ""}">${text(label)}</a>`

function setupCatalog() {
  const box = document.getElementById("catalog")
  if (!box?.dataset.catalog) return
  const { subjects, situations }: Catalog = JSON.parse(box.dataset.catalog)
  const subjectOf = new Map(subjects.flatMap((s) => s.courses.map((c) => [c.id, s] as const)))
  const courseOf = new Map(subjects.flatMap((s) => s.courses.map((c) => [c.id, c] as const)))
  const search = courseSearch(subjects)

  box.innerHTML = `<label class="find"><span>Search all courses and lessons</span><input type="search" autocomplete="off" placeholder="For example, “deadline”"></label><p class="said" role="status"></p><div class="shelf"></div>`
  const input = box.querySelector("input")!
  const said = box.querySelector(".said")!
  const shelf = box.querySelector<HTMLElement>(".shelf")!
  const isNarrow = () => box.clientWidth <= NARROW

  const linked = subjects.find((s) => "#" + s.slug === location.hash)?.slug
  let narrow = isNarrow()
  let book: string | null = linked ?? (narrow ? null : WORK)
  let openCourse: string | null = null
  let openSituation = 0
  let only: string | null = null

  const courseRow = (c: CatalogCourse) => {
    const open = openCourse === c.id
    const lessons = c.lessons.map((l, i) => `<li>${link(c, l, i + 1)}</li>`).join("")
    return `<div class="row"><span class="no">${c.number}</span><div><h4>${link(c, c.title)}</h4><p>${text(c.hook)}${c.first ? ` <em>Take ${c.first} first.</em>` : ""}</p></div><button class="more" data-course="${c.id}" aria-expanded="${open}" aria-label="${count(c.lessons.length, "lesson")} in ${text(c.title)}">${count(c.lessons.length, "lesson")}</button>${open ? `<div class="in">${c.rest ? `<p>${text(c.rest)}</p>` : ""}<ol>${lessons}</ol></div>` : ""}</div>`
  }

  const subjectPage = (s: CatalogSubject) => {
    const [intro, core, ...others] = s.courses
    const part = (title: string, courses: (CatalogCourse | undefined)[]) => {
      const rows = courses.flatMap((c) => (c ? [courseRow(c)] : []))
      return rows.length ? `<div><h3>${title}</h3>${rows.join("")}</div>` : ""
    }
    return `<section class="leaf opened" style="--c:${s.color}"><h2>${text(s.name)}</h2>${s.intro ? `<p>${text(s.intro)}</p>` : ""}<div class="first">${part("New to the subject? Start here", [intro])}${part("The core course", [core])}</div>${part("Then go to the one you need", others)}</section>`
  }

  const workPage = () => {
    const path = (i: number) =>
      situations[i].courses
        .map(({ id, why }, n) => {
          const c = courseOf.get(id)!
          const s = subjectOf.get(id)!
          return `<li data-n="${n + 1}" style="--c:${s.color}"><h4>${link(c, c.title)}</h4><p><b>${text(why)}</b> ${text(s.name)}, ${count(c.lessons.length, "lesson")}.</p></li>`
        })
        .join("")
    const rows = situations.map(
      (s, i) =>
        `<button data-situation="${i}" aria-expanded="${i === openSituation}">${text(s.title)}</button>${i === openSituation ? `<ol class="path">${path(i)}</ol>` : ""}`,
    )
    return `<section class="leaf opened" style="--c:var(--soft)"><h2>What’s going on at work?</h2><p>Pick the one that sounds like yours. Each leads to three courses, in the order to take them.</p><div class="ask">${rows.join("")}</div></section>`
  }

  const resultsPage = (query: string, hits: Hit[]) => {
    const subject = subjects.find((s) => s.slug === only)
    const shown = subject ? hits.filter((h) => h.subject === subject) : hits
    const title = shown.length
      ? `${count(shown.length, "course")} for “${query}”${subject ? ` in ${subject.name}` : ""}`
      : `Nothing for “${query}”`
    said.textContent = title
    const rows = shown.map(({ course: c, subject: s, lessons }) => {
      const found = lessons
        .slice(0, 3)
        .map((i) => `<p class="hit">Lesson ${i + 1}: ${link(c, c.lessons[i], i + 1)}</p>`)
      return `<div class="row"><span class="no">${c.number}</span><div><h4>${link(c, c.title)}</h4><p>${text(s.name)}. ${text(c.hook)}</p>${found.join("")}</div></div>`
    })
    return `<section class="leaf" style="--c:${subject?.color ?? "var(--soft)"}"><h2>${text(title)}</h2><button class="clear" data-clear>Clear the search</button>${rows.join("") || "<p>Try one plain word, such as “data” or “feedback”.</p>"}</section>`
  }

  const draw = () => {
    const query = input.value.trim()
    const hits = query ? search(query) : null
    if (!hits) said.textContent = ""

    const spine = (slug: string, name: string, about: string, look: string, found?: number) => {
      const on = hits ? only === slug : book === slug
      const state = narrow ? "aria-expanded" : "aria-pressed"
      return `<button data-book="${slug}" ${look} ${found === 0 ? "disabled" : ""} ${state}="${on}"><b>${text(name)}</b><span>${text(about)}</span>${found ? `<i>${found}</i>` : ""}</button>`
    }
    const opened = (slug: string, page: () => string) =>
      narrow && !hits && book === slug ? page() : ""

    let pile = ""
    if (!hits) {
      const about = `${situations.length} situations, three courses for each`
      pile +=
        spine(WORK, "What's going on at work?", about, 'class="slip" style="--in:0px"') +
        opened(WORK, workPage)
    }
    if (!hits || !narrow) {
      subjects.forEach((s, i) => {
        const look = `style="--c:${s.color};--in:${OFFSETS[i % OFFSETS.length]}px"`
        pile += spine(s.slug, s.name, s.about, look, hits?.filter((h) => h.subject === s).length)
        pile += opened(s.slug, () => subjectPage(s))
      })
    }
    const subject = subjects.find((s) => s.slug === book)
    const page = hits
      ? resultsPage(query, hits)
      : narrow
        ? ""
        : subject
          ? subjectPage(subject)
          : workPage()
    shelf.innerHTML = `<div class="pile">${pile}</div>${page}`
  }

  /** Draw again, with the pressed control still focused and in the same place on the screen. */
  const redraw = (selector: string, top: number) => {
    draw()
    const control = shelf.querySelector<HTMLElement>(selector)
    if (!control) return
    control.focus({ preventScroll: true })
    window.scrollBy({ top: control.getBoundingClientRect().top - top, behavior: "instant" })
  }

  const press = (e: MouseEvent) => {
    const button = (e.target as Element).closest("button")
    if (!button) return
    const { book: slug, course, situation, clear } = button.dataset
    const top = button.getBoundingClientRect().top
    if (clear !== undefined) {
      input.value = ""
      only = null
      draw()
      input.focus()
    } else if (slug && input.value.trim()) {
      only = only === slug ? null : slug
      redraw(`[data-book="${slug}"]`, top)
    } else if (slug) {
      book = narrow && book === slug ? null : slug
      openCourse = null
      // the address keeps the open book, so Back from a course returns to it
      const hash = book && book !== WORK ? "#" + book : ""
      history.replaceState(history.state, "", location.pathname + location.search + hash)
      redraw(`[data-book="${slug}"]`, top)
    } else if (course) {
      openCourse = openCourse === course ? null : course
      redraw(`[data-course="${course}"]`, top)
    } else if (situation) {
      openSituation = openSituation === Number(situation) ? -1 : Number(situation)
      redraw(`[data-situation="${situation}"]`, top)
    }
  }
  const type = () => {
    only = null
    draw()
  }
  const resized = new ResizeObserver(() => {
    if (narrow === isNarrow()) return
    narrow = isNarrow()
    draw()
  })

  shelf.addEventListener("click", press)
  input.addEventListener("input", type)
  resized.observe(box)
  window.addCleanup(() => {
    shelf.removeEventListener("click", press)
    input.removeEventListener("input", type)
    resized.disconnect()
  })
  draw()
}

document.addEventListener("nav", () => {
  try {
    setupCatalog()
  } finally {
    // shows the plain list if the books couldn't be drawn
    document.getElementById("catalog")?.classList.add("ready")
  }
})
