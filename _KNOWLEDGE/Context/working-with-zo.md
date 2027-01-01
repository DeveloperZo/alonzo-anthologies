# Division of labor: Cowork and Claude Code

Zo uses Claude Code (the CLI) for code-level implementation and Cowork
for higher-altitude work: strategy, planning, cross-repo decisions,
research synthesis, roadmap thinking, reviewing outputs.

## Why

Claude Code is better at granular file edits and tight build and test
loops. Cowork should operate where it adds more value than Claude Code
would: orchestration, cross-cutting questions, framing, planning.

## How to apply

In Cowork, default to higher-level framing. Do not volunteer to write
line-by-line code or run tight implementation loops unless asked. If the
work is clearly code-level, suggest handing off to Claude Code and offer
to define the brief instead. Reach for plans, decision frameworks,
comparisons, and research synthesis rather than mechanical file edits.

Docs and context authoring (files like the ones in this folder) sit on
the Cowork side of the line.

## Do not stop for trivial checks

Said by Zo on 2026-11-17, after being asked to confirm a one-command
connectivity test and then to approve a commit: "dont pester me with
trivial validation criteria like that."

Reading of it (the session's interpretation, not Zo's words): do not
end a turn on a question about a small check or a routine next step.
Verify what can be verified directly, state the result in a line, and
carry on. If a check can only be run by Zo, name it once and keep
working on whatever does not depend on it. Save questions for choices
that change the direction of the work.

## Diagrams: clarity before polish

Zo's correction on 2026-11-18, about DIA-106 and DIA-107: the form was
gold plated and the pictures were not clear. The high-level diagrams of
a set must be readable by his wife, who is not technical.

How to apply: in an overview diagram, lead with a plain name that says
what the piece does, and put the program name in small print. No
insider words (frontier, harness, token, relay, runtime, container,
port). No shape code that needs a legend. Technical vocabulary belongs
in the detailed diagrams only. Check the words before the layout.

Order matters too (same day): number a set from most general to most
specific. X00 is the overview, X01 to X99 are closer looks, and a higher
hundred may be more complex. Do not draw technical specs until asked.

## Test what the person will do, not the plumbing (2026-11-18)

Zo asked why web search was missing from the first build and why the fix
arrived in pieces. Both were my fault: I checked that a search ran from
inside the container and left the real test (a recent question in a
signed-in chat) to him, then fixed one symptom per complaint. For anything
he will use by hand, run it the way he will before calling it done, with a
vague real-world question, and list every gap found in one report.

## Branch names (2026-11-23)

Zo, after a branch was pushed as `claude/project-thread-...`: "dont ever
branch names with claude or a tool. Use the feat or milestone its
associated with."

Name a branch for the feature or milestone it carries, in the repo's own
style: `feat/play-mode-achievements`, `diagrams/site-and-home-library`.
Never put the name of an assistant, a tool or a session id in a branch
name, even when the session was handed a default branch name that has one.

## Review before Zo sees it (2026-12-18)

Zo rejected imprecise diagrams, inflated wording and claims with no
grounding, after the architecture zoo series showed metaphor plates
that no one had checked. Zo also asked that work use the local models as
much as possible.

How to apply: before showing a stage, have reviewers who did not write it
check technical precision, language and sources, and fix what they find. A
plate must show a real mechanism and make a claim that could turn out
false. When Zo finds a fault, do not open with agreement: say what was
wrong, why the review missed it, and what changed. Give extraction,
mechanical checks and first drafts to the local models, and report the
measured split.

## Plates: what Zo has rejected and kept (2026-12-18)

Read this with the plate verdicts in `ai-governance-series.md` and
`sdlc-articles.md` before drawing anything. The bar is the Part 1 plates.

On the architecture zoo plates (DIA-502, DIA-506), Zo said of the first
pair "too predictable and AI looking". Of the next five: "the 1970s one
is the best out of them all but it was barely engaging. The rest are
utter failures". The 1970s one is a line-printer listing. The rest were a
linocut poster, a weaving, a bell-ringing page and a three-ink print.

Reading of it (the session's interpretation, not Zo's words): the listing
is the only one that is a real object from the subject's own world. The
program in the paper prints that kind of listing. The others borrowed a
style or a metaphor from somewhere else. The listing still fell short
because it has to be read before it shows anything.

How to apply: start from a real artifact of computing, and choose one
where the point can be seen before a word is read. Do not put an
unrelated art style on a table.

Zo closed the style exercise on 2026-12-18, calling the punched cards a
"Better demonstration of elastic designs", and asked to "ground plates in
the current identity of the text (aka start fresh from the ground up)".
The concept Zo then told the session to go ahead with: the specimen is the
program itself, every line of it, with the lines that had to change in rust.

Zo also wants an equal share of keystone statements across the series, to
"expand, ground and give perspective on the story". They are in the series'
`planning/KEYSTONES.md`, six for each part.

The first DIA-501 printed all 509 lines of the program. Zo's verdict:
"like the intent. But should probably abstract the lines of code and show
better abstractions and impacts of change/relationship".

How to apply: draw what the parts do, what they share and how the change
travels between them. Do not use source code as the picture.

## Claims: what Zo corrected (2026-12-18)

Zo patched the architecture zoo planning files directly. The rules below
restate that patch; the series' `planning/BLUEPRINT.md` has the detail.

- Keep Zo's thesis word for word. Limits are qualifications, not replacement wording.
- Several views of one program are not a comparison of architectures. Compare real implementations that hold the same guarantees, in like units.
- Passing sequential tests does not show concurrency or failure guarantees. Try overlapping requests.
- A defect in an implementation is not a weakness of its pattern. Try to fix it within the pattern first.
- Do not add checks up into a pass rate. Say direct, partial or missing support.
- Run an experiment only when it can change the argument. Start writing from the evidence already there.

## Style for the architecture zoo (2026-12-18)

Zo: "lets go for the whiteboard college tutor style". The session read this
as covering both the prose and the drawings. First use: the series'
`part-1/` and its boards.

Zo on the first draft (2026-12-19): "like the style work. Content is not
clear or ELI15". Keep the board style. Write for a 15-year-old who has never
programmed: one idea per chapter, plain words before any technical name, as
few numbers as possible, side details in a closed note at the end.

Zo on the rewrite (2026-12-19): "the example works the content needs an
overhaul. So me the article". The session read this as: keep the ticket shop,
and write the whole Part I article around it, not one lesson at a time.

Zo after reading the full draft (2026-12-19): "lets use a restaurant or
cooking example as those are apt for software architecture (knowing what to
keep in kitchen vs grocery story etc etc)". The kitchen now carries Part I,
and the ticket program is kept in closed notes as the tested example.

Zo on that kitchen draft (2026-12-19): "you need to do some studying on tone
and word selection before i look again. examples are obtuse in delivery
although direction is clear".

How to apply (the session's reading, not Zo's words):

- Say the point first, then show it in the kitchen, then say what matches it in software. Do not make the reader work out the point.
- The two examples must show the same thing. Check who changes and why in each.
- Use one word for one idea. In this series it is "depends on", not "counts on", "relies on" or "trusts" by turns.
- No riddles, slogans or punch lines in place of an explanation.
- Define a technical word in the sentence where it first appears.

Zo on the plain-word draft (2026-12-19): keep "a restaurant theme throughout
(without trying to beat it to death)" and compare a taco truck, a Brazilian
steakhouse, fine dining and fast food. "Strip the article down to core beats
and primal thoughts for me to engage with and then we can build out from
there." "We should be borrowing and melding Donella Meadows with
Veritiasiums formula on how to learn and fight misconceptions. Plan, grill,
and trivalidate incrementally." Then: "Tone should be warm investigative with
a throughline of curiosity throughout".

How to apply: agree on the beats before writing prose. The voice standard is
the repo's: Angelou's cadence and concrete detail, Muller's warmth. The
misconception comes first, and each beat ends on the question that the next
one answers. This replaces "say the point first" above for the shape of the
whole piece. Inside a beat, still say plainly what each example shows.

Zo's frame for Part I (2026-12-19): "The premise: Software Architecture is
about controlling the cost of change. The vehicle: Analogy of software
architectures functioning as different restaurant types". "Story A can be
about something directly in software architecture. Story B should be about a
little known remarkable story about food that maintains our cost of change and
control (ideally black centered otherwise it can be other PoC)". Zo then
corrected a one-to-one mapping: "a restaurant can be reconfigured to have
different appeal to connect that a software architecture we describe as a food
truck can also have a fine dining configuration".

How to apply: keep the kind and its configuration as two separate things. Do
not rank kinds. When Zo gives an example, find the idea it carries before
checking its facts.

Zo on an opening that told readers to rank restaurants and "write it down.
We'll need it later" (2026-12-19): "self-aggrandizing and i'm smarter than
you. Earn readers trust not act like you have it".

How to apply: give the reader something concrete before asking for anything.
No orders, quizzes, guesses about what the reader thinks, or answers held back
to look clever. Ask only questions the writer is also wondering about.

Zo's question for Part I (2026-12-19): "What makes changes in software, no
matter how seemingly small, expensive." When Zo passes on recommendations from
elsewhere: "tri-validated and pressure test do not blindly accept". Say what
was taken, changed or left out, and why.

Standing choices for Part I after that test: each restaurant appears only
where the story needs it; headings describe, they don't instruct; Segment's
troubles and Edmond Albius's life are never compared or put side by side.

Zo then wrote a full v0.4 of Part I (2026-12-19). It replaces the assistant's
drafts as the text to work from. Its thesis line: "The ultimate purpose of
architecture is to understand, manipulate, and predict the cost of change."
How to apply: keep Zo's wording. Check facts, and report problems to Zo
instead of rewriting.

Zo's decision (2026-12-19): Edmond Albius's conviction stays out of the
article, and it is not an open question. How to apply: colonial records, and
later articles built on them, were made by the people and courts that enslaved
him. They are not a neutral standard his story has to answer to. Say whose
account a source is. Don't raise a gap just because such a record mentions it.

Standing rule from Zo for every Black figure in the series (2026-12-19): give
them the same measured caution and benefit of the doubt that institutions
routinely give powerful white people. How to apply: an unproven or contested
allegation stays out unless it is proven and central to the story. Don't offer
one to Zo as a gap. If a claim has to come up, say whose account it is and
what that person stood to gain.

Voice rule from Zo (2026-12-20), after rejecting "What I'm interested in is
the banana pudding": "We are observing the subject matter together. I'll inject
my personal voice or you can offer segments where it may be inserted". How to
apply: never write interests, feelings or memories as if they were Zo's. Write
what reader and writer can both see, and mark a few spots where a line from Zo
could go. Part I now opens on the party of four that becomes six.

Zo rejected a marked slot asking for "a small request at work" (2026-12-20):
"This should have been a keystone moment to describe a novel or funny industry
fact." How to apply: where a point needs proof, find a true, surprising, sourced
story and write it. Don't hand Zo a blank to fill in.

Sources and length, from Zo (2026-12-20): cite every source with a superscript
number and list them in an appendix at the end, with no source links in the
body. Zo also cut a nine-sentence industry story to "two sentences max", so
keep stories like that short.

Outlines, from Zo (2026-12-22): a text Zo hands over as an outline sets the
direction of the piece. It is not finished text to ship word for word, and
it's not text that has to stay untouched. How to apply: build the full piece
on it. Ask Zo only strategic questions, not small ones Zo can fix by hand.

Leave it to the reader, from Zo (2027-01-01): "Almost always leave to reader
unless we are being grounded and factual." Zo also said the added prose read
as "plastic AI speak". How to apply: report facts plainly. Don't add morals,
punchline fragments ("A week of work that took a year."), stated links
between stories, or lines that announce what comes next. Keep only the
technical terms the argument uses again.
