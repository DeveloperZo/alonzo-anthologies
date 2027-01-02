import { QuartzComponent, QuartzComponentConstructor } from "./types"
import style from "./styles/catalog.scss"
// @ts-ignore
import script from "./scripts/catalog.inline"

/** Carries the script and styles for the course list on /learning-series/. The list itself is page content. */
const CourseCatalog: QuartzComponent = () => null
CourseCatalog.css = style
CourseCatalog.beforeDOMLoaded = `document.documentElement.classList.add("scripted")`
CourseCatalog.afterDOMLoaded = script

export default (() => CourseCatalog) satisfies QuartzComponentConstructor
