# Alonzo's Anthologies: quest data and what reaches the printed resume

The React SPA branded **Alonzo's Anthologies** lives at `anthologies/resume-series/resumeContent/`
and renders one dataset,
`src/data/quests.data.tsx`, through four views. Which view shows which
quest is decided by `Quest.type`, and those rules are not obvious from
any single file. The professional summary and the four core
competencies live in `src/data/profile.data.ts`. ResumeView and
CareerTimeline both read that file, so a change in one place reaches
the printed resume and the timeline.

## The base resume leads with architecture and engineering (2026-11-20)

The untailored data is written for Architect and Senior or Principal
Engineer roles, not management (Zo, 2026-11-20). A management
application is an overlay, like `topstep-em`.

What that means in the shared files:

- **Summary** opens "Software architect and principal engineer" (Zo chose principal over senior, 2026-11-20; the only Principal title held is Principal Technologist on the consulting work) and says
  "sets technical direction across teams". It does not say "Technology
  leader" or "leads cross-functional teams".
- **Bullet order** in quests 1, 2, 3, 4 and 8 puts design and build work
  first and people or executive work last. Quest 1 ends on the hiring
  bullet. Quest 4 ends on the two interim director bullets. Quest 12
  keeps advising first, because advising on technical direction is
  principal-level work.
- **Skills** lists the Leadership group last, with technical leadership
  and cross-team planning ahead of engineering management inside it.
- **Competencies** list Technology Leadership last.

Nothing was added or removed and no title changed. Titles are facts:
quest 1 stays Software Engineering Manager.

Two things to know before changing this again:

- An overlay that lists every key in `order` is unaffected by base
  order. An overlay that omits a quest inherits it. On 2026-11-20 the
  only inherited case was `topstep-em` quest 8.
- Overlays cannot change the Skills section, so its group order reaches
  every company package, including management ones.

The check used for this change: dump the data untailored and under every
overlay before and after, then confirm for each quest and variant that
the set of bullets, their wording, and all other fields are identical
and only order differs. Then `npm test`, `npm run apply:package -- base`
(must stay 2 pages with a text layer), and a look at each view.

## What each view filters on

| View | File | Shows |
| --- | --- | --- |
| Printed resume | `components/ResumeView/ResumeView.tsx` | `career` under Professional Experience, `independent` (except quest 11) under Independent Consultant, `education` under Education, `hobby` under Independent Projects |
| Career timeline (work only) | `components/CareerTimeline/CareerTimeline.tsx` | Everything, side projects inline with roles |
| Accomplishments (both modes) | `components/Accomplishments/Accomplishments.tsx` | Everything, bucketed by type into four filter sections |
| Quest detail (work) | `components/QuestDetail/QuestDetail.tsx` | Any quest by id |
| Quest detail (play) | `components/QuestMachine/QuestMachine.tsx` | Any quest by id, as a factory machine window |
| Play-mode home | `components/Factory/Factory.tsx` | Every quest as a machine on the career factory floor |

## Play mode is a factory (2026-11-09)

Play mode opens on a Factorio-style career factory. Each quest is a
machine in date order; career and education sit above the bus,
independent and hobby work below. Tags are the machine's recipe, and a
tag held by two or more quests rides a belt from the earliest holder to
every later one. `utils/factoryModel.ts` computes all of it from
`quests.data.tsx`, so editing tags rewires the floor. The tag families
(Platform and Software Architecture ride as Architecture, Technical
Leadership as Leadership) and the short machine names live in
`data/factory.data.ts`. Machine names follow the printed-resume rule:
no client, product or game names.

Opening a machine zooms the camera in and shows QuestMachine: an
assembler band (ingredients, a tenure bar, Experience and Knowledge
outputs) over a Factoriopedia pane (made in / used in for each shared
ingredient, then every accomplishment with its learnings). A full
tenure bar is the longest non-education role, not completion. Esc, E or
browser Back return to the floor with the last open machine selected.
Play-mode pages use a plain full-screen panel; the retro TV image is no
longer shown.

The site opens in play (retro). On 2026-11-10 that became the default,
and browsers that had the old sleek default saved were moved to retro
once. A choice made after that is kept in `appTheme`. While retro is
showing, a tip under the navbar points at Sleek Mode for a traditional
site. Closing it or following it stores `sleekTipDismissed`.

Play mode has no timeline: the factory already lays the career out in
time, so the Quest Log link is gone and /timeline sends play mode home.
Achievements is one page shared by both modes, with the same filters and
wording; play mode only reskins it in the factory's dark panels.

## Dates read the UTC month

Quest dates written as 'YYYY-MM-DD' parse as midnight UTC. Local
getters show the month before in US time zones, which is how quest
pages once read Sep 2018 for an Oct 2018 start. Every view now formats
through `utils/questDates.ts` (UTC month, whole-month tenure, ongoing
when the end year is 2030 or later), matching the printed resume.

The PDF is a DOM capture of `.resume-container` (`utils/pdfGenerator.ts`).
Capture switches the page to sleek (the work theme) for the snapshot,
adds the `resume-print` class and a fixed A4 width, then restores the
page. The package print (`#/resume?print=1`) forces that same sleek
theme. The on-screen resume still follows the current mode. That class
is the two-page layout (2026-10-22). The on-screen resume does not use
it. Independent Projects carries `screen-only`, so
the on-screen resume shows it and the PDF does not (2026-10-22). An
education detail that repeats the degree heading is not listed.

## Decisions taken 2026-08-25

**Side projects are one combined quest, not one per project.** Quest 8
covers InfinityQube and Gatekeeper Bastion. Quests 8 and 9 used to be a
Unity entry and an AI-tools entry; both were replaced. Quest id 9 is
now unused and the gap is deliberate, so existing links to quests 10, 11
and 12 keep working. The Quartz site is the host of this resume, not a
printed project.

**Serennovas is quest 12, not a side project.** It is a paid independent
engagement, typed `independent`. On the printed resume it is the
Independent Consultant section, between Professional Experience and
Education (2026-10-19). Its date
range was corrected from a Jul 2024 end to ongoing after the repos
showed work through Aug 2026. Do not retype it as `hobby`.

**Quest 8 starts April 2025 because that is where the evidence starts.**
The first commit of InfinityQube is 2025-04-29. The old Unity entry
claimed Jun 2012 and nothing supported it. The date is anchored to the
first commit of the earliest project in the entry. If more projects
join the entry, the start date moves to match.

**`externalLink` is wired and used.** It renders as a Repository row in
QuestDetail and as a link under the project name in ResumeView. Only
`github.com/DeveloperZo/alonzo-anthologies` is public; the Gatekeeper Bastion
repo returns 404 unauthenticated and Serennovas is a private Azure
DevOps repo, so neither can be linked.

## Editorial contract for quest content

Accomplishment lines name at least one of: the artifact built, the
constraint it was built against, or the decision made and what it cost.
Claims are pulled from commit history and repo state so a reader can check
them. `learnings` holds one specific non-obvious thing per accomplishment,
or nothing. QuestDetail hides the Skills section when a quest has no
learnings, so empty is safe.

Every quest except 10 (education) now follows it. The printed bullets
do. Some on-screen learnings on quests 1 to 4 still use the "Learned
that... / Discovered that..." boilerplate.

**Zo is the source of facts (2026-11-28).** This is Zo's personal site,
not an HR record. Zo's statement settles a title, number or scope. Do
not ask for documents. Do ask what a number measured and what Zo did
versus the team, because an interviewer will.

**Validation pass, 2026-11-28.** Three passes (sourcing, metric
definition, reader clarity) ran on every printed bullet. Zo's answers:

- Titles: Progyny is Software Engineering Manager. Inspire11 and
  Productive Edge print as Senior Consultant; the architecture function
  is carried by the bullets.
- Progyny: "seven teams" cut. The HIPAA vendor bullet cut. The "90% of
  refined work in two weeks" bullet cut; what it stood for (Zo did the
  analysis and initial solution for the team's tickets) folded into the
  planning bullet.
- Inspire11: the component library was the primary factor in the $2M
  extension and is still in use. The 40% is throughput, not story
  points (Zo), read at the role's scope across the five teams.
  Zo managed the five teams through their leads (Zo, 2026-11-29). The
  base says so in the role description and the mentoring bullet; the
  architecture still leads.
- Productive Edge: the stack inventory is out again; the bullet says
  "in whatever stack the client ran".
- Lendr: lines of code are not the dimension. It was 350k, and the
  bullet now says the entire application, refactored in three months.
- Boeing numbers stay as they are (2012 to 2016, not worth reworking).
- Also stated by Zo: performance reviews for the Progyny team of five;
  root cause analysis and corrective actions after Lendr outages; daily use
  of Jira, Confluence and Slack (Skills, Delivery Tools). PCI DSS and
  tokenization were never in scope: do not claim them.
- Also stated by Zo: at Progyny, prioritized the team's work against the
  product roadmap with Product and tracked cross-team risks and
  dependencies (planning); the design work is its own bullet (design). At
  Lendr, as tech lead, owned high availability, operational reliability
  and escalations for the payment portal (operations).

Quest 1 is written at director altitude on purpose: bullets lead with the
decision and name who else it bound, not with the artifact. The printed
title is Software Engineering Manager (Zo, 2026-11-28). Do not
put Director or VP on the resume. Do not describe this role as the
CareConnect program, product, or platform lead. Internal names
(CareConnect, Business Services, Mothra, Aidbox, cc_toolkit, nSpec) stay off the printed
entry.

**Superseded in part (2026-11-28):** quest 1 is now five bullets
(planning, design, architects, ai-sdlc, team). The 2026-08-31 note below is kept
for history.

**Quest 1 is five bullets, 3 Director / 2 Senior Manager (2026-08-31).**
Aligned to the evidence register the same day. Director spine first:
managing platform services and named-domain API contracts
(eligibility, benefits, member profiles, claims, patient-reported
outcomes), the delivery and operations path including the shared Datadog
view, and a shared delivery workbench for release evidence. Senior
Manager spine: a VS Code extension and CLI that gates AI-generated
changes, then mentoring developers on using AI-assisted work to
enhance the SDLC. Internal tool names (cc_toolkit, nSpec) stay off
the printed entry. The same rule as CareConnect and Mothra: translate
to the concept an outside reader already has. The platform scale is 7M lives (Zo, 2026-10-19: say 7M everywhere). Direct reports are a team of 5.
Both stay on the overview and the first bullet. Dropped claims the
register does not support: leading the program, 7 teams and two-quarter
commitments, and HIPAA vendor selection. Do not claim
marketplace adoption or workbench user counts. The QuestDetail summary
no longer enumerates the bullets.

**Quest 2 uses the same printed bar (2026-08-31).** No verdict
sentences. No method inventories (pair programming, coaching sessions).
The overview already names five teams and one full stack load, so the
first bullet does not restate that split. Mentoring is the architecture
and the delivery against it, not a promise that they would carry it
after he left.

**Quest 3 uses the same printed bar (2026-08-31).** Four years, so
seven lines stay. The stack inventory is gone: architecture
responsibility across stacks, including unfamiliar ones, not a list of
six frameworks. FreedomPay is a payment-processor certification. The
estimate-and-architecture aphorism is gone. Scaffolding starts
engagements from a shared baseline; it does not editorialize about
copying the last project.

## The description field is a role overview

`description` renders under the job header in ResumeView and as the card
blurb on the timeline. It is the line that says what the person was
responsible for in that role.

**Verb first, telegraphic, about 11 words.** Drop articles. Drop
qualifiers. Name the scope and the number and stop.

    Managed a team of 5 on a rebuild covering 7M lives
    Refactored entire lending platform prior to leading engineering through executive transition

Two failures to avoid, both of which this file has had. A noun phrase
reads as a caption, not a job entry: "Greenfield rebuild of a fertility
and family-building benefits platform covering roughly 7M lives." A
full grammatical sentence with every article and qualifier intact is
merely wordy: "Led the platform services team through a ground-up rebuild
of a fertility and family-building benefits platform serving roughly 7M
members."

Note this register is specific to `description`. Accomplishment bullets
keep their articles, where "a team of 5" reads better than "team of 5".

Do not restate the title and company as a label, which is a different
failure and the one that produced the caption style in the first place.
"Platform manager on the greenfield rebuild of Progyny's..." repeats
both lines directly above it. A verb that happens to echo the title is
fine when it is doing work in a sentence: "Managed platform
services" under a Software Engineering Manager heading reads normally.

## Length band

Accomplishment descriptions run roughly 15 to 41 words. Bullet counts
scale with tenure and recency, from 3 on the oldest roles up to 8 on a
current one. Quest 1 is 5 on purpose. Do not tighten the spread: uniform
length is one of the things that made an earlier version read as
machine-written.

## Voice

**Zo's voice, taken from the entries themselves, not from a style
imposed on them.** Read the existing entries before writing new ones.

Learnings are one line. They open with a verb of acquisition ("Learned
that", "Learned how to", "Learned to", "Discovered", "Found"), carry no
terminal period, and do not run to a second sentence. Plain business
vocabulary. Occasionally blunt about a gap: "Learned to be proficient in
architecting for a language I was not well-versed in." Occasionally
emphatic: "Learned to make decisions WITH constraints instead of against
constraints."

Accomplishment descriptions are one sentence, past tense, verb first.
Two sentences only when the second carries a fact the first cannot hold.

Use an indefinite article on first mention. "Built and led a team of 5",
not "the team of 5". "Built a shared UI component library", not "the
shared UI component library". A reader meeting something for the first
time has no referent for "the". Use "the" only when a possessive, a
relative clause or an earlier bullet has already fixed what is meant, as
in "the client's software suite" or "the publishing pipeline the site
is served from".

No internal vocabulary. Terms from a project's own method, "kill
criteria" being the one that got through, mean nothing to a reader and
read as jargon. Say the plain version: "cancelled the ones that stopped
being worth building".

What this is not: narrative. No scene-setting, no "I went in expecting X
and found Y", no anecdote structure. Two earlier passes on this file got
that wrong in opposite directions, first with compressed epigrams and
then with conversational storytelling. Both were a register imposed from
outside. The entries already had one.

Three habits that produced the epigram problem and should stay gone:

- **The aphorism.** "A phased plan is a credibility instrument." Twenty
  consecutive of those is what manufactured prose looks like.
- **The trailing judgment clause.** "which meant X", "so that Y". Reads
  well once per entry, mechanical by the third.
- **The colon followed by a rhythmic list of three or four.** At most one
  across all summaries.

Summaries must not restate their own bullets. The summary renders
directly above the accomplishments list, so overlap is visible.

## The side-projects entry stays general

Quest 8 is one combined entry for InfinityQube (Apr 2025–Feb 2026) and
the Unity FPS (Gatekeeper Bastion and its Protocol predecessor). The
printed resume (2026-08-31, fifth pass) carries scale and AI leverage
in plain language: nearly 500 commits (315 + 177), over 600 C# files
(336 + 306), architecture specified and enforced in the build, and
the implementation generated rather than typed. Do not name either
game. Do not print collision matrices, assemblies, serialization,
harnesses, or complexity scores. Do not use raw git insertion totals
(Bastion's millions are asset churn). Git authors are almost all
ArchitectZo, so do not invent an authorship percentage; the unwritten-
code claim is the method, not a measured split. Do not print the Quartz site
or link any other public repo. Start date is April 2025, first InfinityQube
commit. No `externalLink` on this quest.

Left off the printed card on purpose: the Quartz site (this resume's host),
the n7/Discord family-assistant stack (personal), Plumbing (thin
website prototype), PortfolioSite and RoderickSite (old static sites),
The Bonds (fiction), and Serennovas (quest 12, paid consulting).

## Independent consulting entries

Quests 11 and 12 are both independent engagements. The printed title
is Principal Technologist (Zo, 2026-08-31; spelled Principal, not
Principle). They are told apart by `company`: "Independent Consulting,
Enterprise Architect" for the hedge fund assessment and "Independent
Consulting, Principal Technologist" for the Serennovas engagement. The
client's sector lives in `titles.sleek`.

On the printed resume they are not Professional Experience. As of
2026-10-19 quest 12 is the Independent Consultant section, between
Professional Experience and Education. The hobby project is a separate
Independent Projects section after Education on screen, and is omitted
from the PDF. Quest 11 (hedge fund)
stays in the dataset for Timeline and Accomplishments but is excluded
from the printed resume (2026-08-31).
The heading on the consulting card is the function after the comma.

Quest 12 is full stack plus founder advising, not data or corpus work
(Zo, 2026-08-31). The overview says that once: built the product full
stack and advised founders on technical direction. Printed lines then
enumerate work a reader can follow: the identity-provider stop as
advice that landed, search/family/documents end to end, sign-in and
server-side plan limits, and saved searches plus the trial and paid-
plan demo screens. Do not repeat "full stack" in every bullet.
Do not claim corpus load counts, weekly ingestion, production
hardening, or a launch. Do not name Serennovas, BLAST, or Stripe. Do
not explain the product. Do not attach Phase 1, 4, or 6 board items
to this entry.

Two distinct `company` strings is deliberate. In Accomplishments the two
engagements share one role button (Principal Technologist) and split
into two company buttons. Do not collapse them back to a single
company string.

## Traps

Quests without a `company` are bucketed as career, not by their real
type. Accomplishments synthesizes "Personal Project" as the company for
those quests, then looks the type up by company string and finds nothing.
Quest 8 states `company: 'Personal Project'` for exactly this reason.

Role strings are the join key in Accomplishments. A role reused across two
quests of different types gets bucketed by whichever quest appears first
in the array. Give each quest distinct role names unless the shared
bucket is what you want.

`getRetroDescription` and `getSleekDescription` used to rewrite
descriptions per theme and were removed on 2026-08-26. The retro one
prepended a role-flavored prefix ending in "to " and expected a bare verb
phrase after it, which mangled any description beginning with Led,
Transformed, Co-led, Enhanced, Developed or Rotated, and could never work
against a full sentence. Descriptions now render as authored in both
themes. Retro character comes from the quest titles, the pixel icons and
the labels. Do not reintroduce a per-theme rewrite of authored prose.

## Company tailoring is an overlay, never an edit (2026-11-09)

A company's version of the resume lives in `src/data/tailoring/<id>.ts`, not in edits to `quests.data.tsx` or `profile.data.ts`. Editing the shared files per company made every rebase onto `main` conflict. See [ST-013](../Stories/ST-013-ApplicationPipeline.md).

**Every accomplishment has a `key`.** It is short, lowercase, unique within its quest, and required by the type. Overlays refer to bullets only by key, because wording changes (the 2026-11 casual-voice rewrite changed nearly all of it).
- Rename a key only together with every overlay that uses it. `npm test` fails if an overlay names a key that does not exist.
- A new accomplishment needs a new key.

**What an overlay can change:**
- the target role, the summary, and competency text (by title)
- a quest's overview line, summary, and tags
- the bullet order (by key)
- a bullet's wording or learnings (by key)

It cannot add bullets. A new fact goes into the shared data first, so every view and every company gets it.

**Overlays are inert by default.** They apply only when the build sets `REACT_APP_TAILORING=<id>`, which only `npm run apply:package -- <id>` does. The live site, `npm start`, and tests are always untailored. That is why overlays can be committed to `main`.

**The printed resume has two paths:**
- "Download PDF" makes an image PDF through `pdfGenerator.ts` (ST-008 will retire it).
- `#/resume?print=1` renders the print layout alone, for the package command's text PDF.

Both use the `.resume-print` rules.

**Tone, wording, placement pass, 2026-11-29.** Skills regrouped so each
term sits under the right heading: Cloud & Data (Azure, AWS, not "Azure
Cloud"), Operations (incident management, RCA, observability), Quality &
Compliance (testing, HIPAA), Delivery (Agile, Jira, Confluence, Slack,
Azure DevOps). Cloud-native is not an architecture term (Zo). Summaries
are written in the register of Zo's own prior summary ("Strategic
technology leader with over a decade...") rather than clipped,
AI-sounding prose; no numbers or employers in the summary.

**Titles and fixes, 2026-11-29 (Zo).** Inspire11 prints as Senior
Architect: the function was architect, and the agency ranked everyone
"consultant". Lendr's negative sprint velocity is literal (Zo confirmed).
SWC folded into one bullet; "selective", "at all hours", "end to end"
repeats and the loose "SQL" skill removed.
The biotech consulting entry prints as Principal Technologist (Part-time), Mar 2024 to May 2025, capped at the end of Inspire11 (Zo, 2026-11-29). The game project stays: it is personal time.
