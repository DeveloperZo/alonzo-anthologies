# LOGIC-100: marking guide

<!--
Purpose: What a marker looks for on each board and check, and how the marks choose the next lesson.
Status: draft
Owner: zo
Human id: logic-100-rubric
Update trigger: when a board changes, or a photo shows a good answer this guide missed
Last updated: 2026-12-26
-->

**Zo: this file gives the answers. Read it after your boards are photographed.**

How to mark, and what each result leads to, is in the [course guide](../COURSE-GUIDE.md).
Everybody does check 5, whatever the boards show.

## Board 1: Four arguments

| Look for | Clear means | Lesson |
| --- | --- | --- |
| Which ones follow | A and D follow. B and C don't | 1 |
| A counter-situation | For B and C, a fine deploy with rising errors is drawn or described. One picture serves both | 1 |
| The rule weakened to "usually" | A becomes "probably". D no longer has to be true, and how much is left depends on things the rule doesn't give, such as how common bad deploys are. B and C still don't follow | 2 |

Common belief to catch: "B is right because errors rising is what bad deploys do." Open lesson 1 with it.
On D, "probably not bad" is partly there. Clear adds that the rule alone can't settle it.

## Board 2: The missing piece

| Look for | Clear means | Lesson |
| --- | --- | --- |
| A general rule in the middle | It would cover other incidents: "a spike right after a change usually comes from the change". "If errors spiked, the deploy did it" is missing | 3 |
| Support for the rule, kept apart from it | Past incidents, or how the system works. More detail about this one spike is grounds, not backing | 3 |
| A claim cut to size, with an exception | "Probably", and something that leaves the fact and the rule standing: a dependency failed in the same minute | 3 |

## Board 3: Four objections

| Look for | Clear means | Lesson |
| --- | --- | --- |
| A and D placed | A lands on the fact. D asks why anybody should believe the rule | 4 for A, 5 for D |
| B told apart from C | B breaks the step here: this reason goes, and splitting could still be right. C leaves the reason standing and adds one against | 4 |
| Replies that differ | A: check the record. B: deal with the shared database, or find another reason. C: weigh the two. D: give backing | 4 for A to C, 5 for D |

Splitting anyway for a different reason is a sound reply to B. So is "phase it" for C.

## Checks

A check passes when everything here is clear.

**1. The late email.** The rule forbids "backed up, on time". Last night rules out both "on time" situations. Two survive, so it doesn't follow. The deciding one is "not backed up, late". The second rule is "if the email is late, the queue is backed up", which is doubtful because emails run late for other reasons. Backwards and still true: "if the email went out on time, the queue wasn't backed up."

**2. The tenth migration.** Any valid argument with a false premise. This one is induction: past cases, no guarantee. The added premise is something like "all our migrations finish on time", which makes it valid, and nobody can yet call it true. The cut-down claim says "probably". The two questions test whether the nine resemble the tenth, such as size, or whether late ones were left out of the count, and each says which way an answer would move the claim.

**3. Forty thousand stars.** Six parts from memory: grounds, warrant, backing, qualifier, rebuttal, claim. The warrant covers other libraries: "a library with that many stars is usually safe to depend on". Backing would be a record of how such libraries held up, which may be hard to find. Without it, "possibly" on the course's own scale. The rebuttal is something like an abandoned project or an open security hole. "Safe" may be challenged as too vague, and that counts.

**4. More people.** From memory, A on the grounds, B on the step, C on the claim. The warrant is general: "a team that keeps missing deadlines usually has too few people". Grounds: "one of the two dates was moved by agreement beforehand, so we didn't miss it". "The scope doubled" leaves the miss standing and hits the step. Step: "both slipped waiting on another team", so more people wouldn't have helped. Claim: "a new hire costs the team time before the next deadline". What's left differs each time.

**5. One of yours.** Mark it on structure, not on whether the decision is right: six parts, one level under the warrant, one placed objection, and something that changed because of it. If nothing changed, ask why.
