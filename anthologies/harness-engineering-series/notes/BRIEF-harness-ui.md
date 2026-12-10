# Brief: modernize and stabilize the user's harness UI ("Studio")

Shared context for every researcher, planner and reviewer on this programme. Read it in full.

## The user's words (2026-12-07)

"Please derive and research a plan to modernize and stabilize my harness UI. Take your current work as being evaluated as an intern who would get fired if they presented this for production and I would like to get to industry leading professional. So we need a host of input validation and post execution validation to ensure we steer and execute the vision of having a viable harness alternative to the frontier companies. Use subagents and committee style verification before accepting updates. I expect this task to take no less than an hour and 60% at the bare minimum should be research."

Earlier verdicts from the user on the current work: "You look like an intern. I see no place to have conversations with agents." "How much gold-plating uselessness you added to avoid core competent features." "Resume a recent run is not relevant when those are the same chats that will be on the sidebar." "Claude has a central message chat and the harness decides on the thread (or in our case the bot) to issue it to. Then the bot can answer to the main thread or answer in its own conversation. I understand this is frontier but we can pare this down to our use case." "We don't care about model ability."

Added by the user: "You should be able to generate needed skills if you feel there is missing functionality in the pursuit of my goal. You need to research both harness UI and harness functionality to see the line of what we can provide vs what is frontier locked due to complexity (which shouldn't be much)."

So every report ends with two extra sections:
- **The line:** for each capability you cover, PROVIDE (we can build it to frontier quality with open tools: OpenCode, Cognee, Ollama or llama.cpp, Playwright, our own code), PROVIDE-LITE (a smaller version that serves our use), or FRONTIER-LOCKED (needs a frontier model, frontier-scale infrastructure or a closed service), with the reason and evidence. Default assumption: little is locked; prove any lock.
- **Skills we are missing:** reusable procedures this programme needs that no installed skill covers (for example committee review, input validation, post-run validation, a UI test run), each with a one-line purpose and what it would check. These get written after the synthesis.

## The vision

A viable, self-hosted alternative to the frontier companies' agent harness apps (Claude desktop/Claude Code, ChatGPT/Codex, Cursor's agent, Kiro). The user coined "Integrated Harness Environment" (IHE): an environment centred on agent work, used BESIDE an IDE (VS Code or Kiro IDE), so it never rebuilds IDE features (editor, file tree, git panel, terminal, code search) and deep-links to the IDE instead. No app ecosystem.

Interaction model the user wants (pared down from Claude and Kiro Crew): ONE main conversation; the harness routes each request to a bot (or the user @mentions one); the bot answers inline with a short result and a link to its own thread, which holds the full work (steps, tool calls, approvals). A Threads panel groups threads by Waiting on you / Running / Idle with a one-line status, search and an artifacts strip.

## Hard facts about the current system

- Machines: lemonpepper = the user's Windows desktop (where the UI is used, and where everything runs today). habanero = a Mac Studio (M5 Max, 128 GB) arriving Dec 22 to 31, which will serve the model.
- Model name: `habaneropowder` (today an Ollama alias of a small 9B model on lemonpepper; `habaneropowder-64k` for OpenCode runs). Model answer quality is NEVER a criterion: test the system, not the model.
- Engine: OpenCode (1.19.6 server on 127.0.0.1:4400), the only engine. Memory: Cognee 1.6.12 service on 127.0.0.1:4477, per-bot. Both wired and proven (studio\WIRING-EVIDENCE.md).
- Studio: Node server, no framework, vanilla JS front end, live at http://127.0.0.1:4321. Code: F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\studio\ on local branch mac-studio-split (nothing pushed). Treat the live server and running services as read-only unless your brief says otherwise; never stop them.
- Harness (OpenCode config, task runner, checks, failure ladder): ...\harness\ (31 of 35 capabilities pass, harness\demo\RUN-LOG.md).

## What already exists to read (all under F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\)

- notes\POSTMORTEM-studio.md: what is broken and missing in Studio today, from a 20-minute user session.
- notes\QOL-RESEARCH.md: must-have / nice-to-have / gold-plating matrix across 12 products (first pass, shallow in places).
- notes\PLAN-studio-v2.md and notes\GRILL-PLAN-studio-v2.md: a criteria-first plan (26 criteria) and its grill. notes\PLAN-studio-v3.md may appear: a reshaping around the main-chat model.
- notes\SESSION-SOURCES.md: which other harnesses' sessions can be read (Claude Code, Kiro: yes with tests).
- notes\comps\*.png: the user's reference screenshots (comp1 Kiro Crew chat, comp2 Studio today, comp3 a new-session screen, comp4 Claude main chat plus Threads panel). Open them.
- studio\API.md, studio\WIRING-EVIDENCE.md, studio\qa\QA-REPORT.md, memory\API.md, harness\demo\RUN-LOG.md.

## Method skills (read and apply)

- C:\Users\awill\.kiro\crew\skills\serennovas-plan-grill\SKILL.md
- C:\Users\awill\.kiro\crew\skills\serennovas-trivalidate\SKILL.md
- C:\Users\awill\.kiro\crew\skills\serennovas-quality\SKILL.md
- C:\Users\awill\.kiro\crew\skills\serennovas-design\SKILL.md
- C:\Users\awill\.kiro\crew\skills\serennovas-security\SKILL.md
- C:\Users\awill\.kiro\crew\skills\frontend-design-workflow\SKILL.md

## Rules for every contributor

- Cite every external claim with a link and a date or version. Mark anything you could not verify. Quote no more than a short phrase from any source; summarise instead.
- Separate fact (cited or measured) from recommendation (yours).
- No model-quality claims.
- Never pad: a short, true section beats a long, vague one.
- Write only your own output file. No commits, no pushes, no installs outside your own scratch folder.
