# Learning series

Courses in `anthologies/learning-series/`, one self-contained page each, in seven subjects:
LOGIC, ARCH, SENG, COMM, PMO, UXDES and LEARN, numbered 099 to 105. The rules are in its `COURSE-GUIDE.md`. This file holds decisions the files don't explain.

- **2027-01-02:** Readability pass over all 49 courses, split between the home model (25) and frontier
  subagents (24). The home model (Qwen3.6-35B) is a weak copy editor: 70 of its 926 suggestions were kept, nearly
  all of them sentence or paragraph splits, and some others reversed the meaning. Never apply its rewording unread.
  Zo approved direct signed calls (`home-llm.js`, Research lane) for this pass only. `ask-local.ps1` was refused
  (405: inference needs Factory admission), so the `local-models` skill is out of date on that.
- **2027-01-02:** Zo on the course list: "i dont want the lazy scrollfest", and pointed at the UXDES courses as the
  way to design it. Zo picked the board: all 49 titles on one
  screen, a row for each subject, with a search. The other candidate, a pile of seven books with a list of work
  situations, is in the history of PR 31. The board is drawn from the same entries in
  `content/learning-series/index.md`, so adding a course there is still all it takes. Subject colors, the line under
  each subject on a phone, and extra search words are in `anthologies/learning-series/catalog.json`. Without scripts,
  the page shows the plain list.
- **2027-01-02:** Zo asked for LEARN-099 to 105, "meta", with Veritasium's learning equation, other ways to
  learn that work, and countering misinformation. Derek Muller's article states four conditions and no
  equation. LEARN-100 writes them as a product and says that this is the course's own shorthand.
- **2027-01-02:** Zo on the first LOGIC-102: the examples were "not grounded", and the pacing sounded like
  "you're trying to run ideas into someones head". The guide's "Pace and grounding" section came from that,
  and every course has to follow it.
- **2027-01-01:** Zo asked for the board exercises to go, for exercises "both tactical and strategic in
  nature", and for 099 to 105 in all five subjects. That replaces the earlier rule against writing later
  courses ahead. The guide says what the two kinds of exercise are.
- **2026-12-30:** Zo asked for the courses to be cut to what teaches, and for the series to go on the
  public site. That moved the answers from the `RUBRIC.md` files onto the pages, and took off the
  course process, the lists of later courses and the research about learning. An outline of later
  courses (ARCH-101 to 106 and 200 to 400, LOGIC-101 to 104) is in the git history of the READMEs
  before that date.
- **Readers are anybody, studying alone.** Pages can't assume somebody will mark a photo. If Zo
  sends an answer, mark it against the answer on the page.
- **How a course reaches the site:** the `StageLearningSeries` emitter copies it. Course links need a
  full page load, set in `spa.inline.ts` beside the same rule for `/resume/`.
- **Private copies** of the courses exist as claude.ai artifacts from before publication. The site
  is the current version.
