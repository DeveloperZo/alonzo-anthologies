import { Catalog, CatalogCourse, CatalogSubject } from "../../util/catalog"
import { escapeHTML } from "../../util/escape"
import { courseSearch, Hit } from "./catalogSearch"

/** Same width as the container query in catalog.scss: below it, each subject opens into a list. */
const NARROW = 880
/** What a column is for, by course number. */
const COLUMNS: Record<string, string> = { "099": "Start here", "100": "Core", "101": "Then any" }

const text = (s: string) => escapeHTML(s.replace(/'/g, "’"))
const count = (n: number, one: string) => `${n} ${n === 1 ? one : one + "s"}`
const link = (c: CatalogCourse, label: string, lesson?: number) =>
  `<a href="/learning-series/${c.id}/${lesson ? "#lesson-" + lesson : ""}">${text(label)}</a>`

function setupCatalog() {
  const box = document.getElementById("catalog")
  if (!box?.dataset.catalog) return
  const { subjects }: Catalog = JSON.parse(box.dataset.catalog)
  const numbers = [...new Set(subjects.flatMap((s) => s.courses.map((c) => c.number)))].sort()
  const search = courseSearch(subjects)

  box.innerHTML = `<label class="find"><span>Search all courses and lessons</span><input type="search" autocomplete="off" placeholder="For example, “deadline”"></label><p class="said" role="status"></p><div class="view"></div>`
  const input = box.querySelector("input")!
  const said = box.querySelector(".said")!
  const view = box.querySelector<HTMLElement>(".view")!
  const isNarrow = () => box.clientWidth <= NARROW

  // the address names the open course or subject, so Back from a course returns to it
  const linked = decodeURIComponent(location.hash.slice(1))
  const holds = (s: CatalogSubject) => s.slug === linked || s.courses.some((c) => c.id === linked)
  let narrow = isNarrow()
  let openSubject = subjects.find(holds)?.slug ?? null
  let openCourse: string | null = subjects.some((s) => s.courses.some((c) => c.id === linked))
    ? linked
    : null

  const detail = (c: CatalogCourse, s: CatalogSubject) => {
    const lessons = c.lessons.map((l, i) => `<li>${link(c, l, i + 1)}</li>`).join("")
    return `<section class="detail" id="detail" style="--c:${s.color}" aria-label="${text(c.title)}"><div><h3>${text(c.title)}</h3><p>${text(`${c.hook} ${c.rest}`.trim())}</p><a class="go" href="/learning-series/${c.id}/">Open the course</a></div><ol>${lessons}</ol></section>`
  }

  const cell = (c: CatalogCourse, s: CatalogSubject) => {
    const open = openCourse === c.id
    const number = narrow ? `<small>${c.number}</small>` : ""
    return `<button class="cell" data-course="${c.id}" style="--c:${s.color}" aria-expanded="${open}" ${open ? 'aria-controls="detail"' : ""} aria-label="${text(s.name)} ${c.number}: ${text(c.title)}">${number}<span>${text(c.title)}</span></button>`
  }

  const wideRow = (s: CatalogSubject) => {
    const cells = numbers.map((n) => {
      const c = s.courses.find((c) => c.number === n)
      return c ? cell(c, s) : "<div></div>"
    })
    const open = s.courses.find((c) => c.id === openCourse)
    return `<div class="subject" style="--c:${s.color}"><h2>${text(s.name)}</h2></div>${cells.join("")}${open ? detail(open, s) : ""}`
  }

  const narrowRow = (s: CatalogSubject) => {
    const open = openSubject === s.slug
    const rows = s.courses.map((c) => cell(c, s) + (c.id === openCourse ? detail(c, s) : ""))
    return `<h2 class="subject" style="--c:${s.color}"><button data-subject="${s.slug}" aria-expanded="${open}"><b>${text(s.name)}</b><span>${text(s.about)}</span></button></h2>${open ? `<div class="courses">${rows.join("")}</div>` : ""}`
  }

  const board = () => {
    if (narrow) return `<div class="list">${subjects.map(narrowRow).join("")}</div>`
    const heads = numbers.map((n) => `<div><b>${COLUMNS[n] ?? "&nbsp;"}</b>${n}</div>`)
    return `<div class="board" style="--n:${numbers.length}"><div class="heads" aria-hidden="true"><div><b>Subject</b></div>${heads.join("")}</div>${subjects.map(wideRow).join("")}</div>`
  }

  const resultsPage = (query: string, hits: Hit[]) => {
    const title = hits.length
      ? `${count(hits.length, "course")} for “${query}”`
      : `Nothing for “${query}”`
    said.textContent = title
    const rows = hits.map(({ course: c, subject: s, lessons }) => {
      const found = lessons
        .slice(0, 3)
        .map((i) => `<p class="hit">Lesson ${i + 1}: ${link(c, c.lessons[i], i + 1)}</p>`)
      return `<div class="row" style="--c:${s.color}"><span class="no">${c.number}</span><div><h4>${link(c, c.title)}</h4><p>${text(s.name)}. ${text(c.hook)}</p>${found.join("")}</div></div>`
    })
    return `<section class="results"><h2>${text(title)}</h2><button class="clear" data-clear>Clear the search</button>${rows.join("") || "<p>Try one plain word, such as “data” or “feedback”.</p>"}</section>`
  }

  const draw = () => {
    const query = input.value.trim()
    if (!query) said.textContent = ""
    view.innerHTML = query ? resultsPage(query, search(query)) : board()
  }

  /** Draw again, with the pressed control still focused and in the same place on the screen. */
  const redraw = (selector: string, top: number) => {
    draw()
    const control = view.querySelector<HTMLElement>(selector)
    if (!control) return
    control.focus({ preventScroll: true })
    window.scrollBy({ top: control.getBoundingClientRect().top - top, behavior: "instant" })
  }

  const press = (e: MouseEvent) => {
    const button = (e.target as Element).closest("button")
    if (!button) return
    const { subject, course, clear } = button.dataset
    const top = button.getBoundingClientRect().top
    if (clear !== undefined) {
      input.value = ""
      draw()
      input.focus()
      return
    }
    if (subject) {
      openSubject = openSubject === subject ? null : subject
      openCourse = null
    } else if (course) {
      openCourse = openCourse === course ? null : course
      openSubject = subjects.find((s) => s.courses.some((c) => c.id === course))!.slug
    }
    const open = openCourse ?? (narrow ? openSubject : null)
    const address = location.pathname + location.search + (open ? "#" + open : "")
    history.replaceState(history.state, "", address)
    redraw(subject ? `[data-subject="${subject}"]` : `[data-course="${course}"]`, top)
  }
  const resized = new ResizeObserver(() => {
    if (narrow === isNarrow()) return
    narrow = isNarrow()
    draw()
  })

  view.addEventListener("click", press)
  input.addEventListener("input", draw)
  resized.observe(box)
  window.addCleanup(() => {
    view.removeEventListener("click", press)
    input.removeEventListener("input", draw)
    resized.disconnect()
  })
  draw()
}

document.addEventListener("nav", () => {
  try {
    setupCatalog()
  } finally {
    // shows the plain list if the board couldn't be drawn
    document.getElementById("catalog")?.classList.add("ready")
  }
})
