/** The learning series catalog, as the page at /learning-series/ carries it from the build to the browser. */
export interface CatalogCourse {
  id: string
  number: string
  title: string
  /** The opening of the description, short enough to scan. */
  hook: string
  /** What the description says after the hook. */
  rest: string
  /** A course to take before this one. */
  first?: string
  lessons: string[]
  /** Words people search for that the page itself doesn't use. */
  words: string
}

export interface CatalogSubject {
  slug: string
  name: string
  intro: string
  about: string
  color: string
  courses: CatalogCourse[]
}

export interface CatalogSituation {
  title: string
  courses: { id: string; why: string }[]
}

export interface Catalog {
  subjects: CatalogSubject[]
  situations: CatalogSituation[]
}
