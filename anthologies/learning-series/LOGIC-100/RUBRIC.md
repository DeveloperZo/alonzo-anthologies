# LOGIC-100: marking guide

<!--
Purpose: What a marker looks for on each board, check, the review board and the final project.
Status: draft
Owner: zo
Human id: logic-100-rubric
Update trigger: when a board or check changes, or a photo shows a good answer this guide missed
Last updated: 2026-12-27
-->

**Zo: this file gives the answers. Read it after your photo is posted.**

How to mark, and what each result leads to, is in the [course guide](../COURSE-GUIDE.md).
Answers to the lessons' problems are on the page itself, closed under each problem.

## Boards

### Board 1: Four arguments (lessons 1 and 2)

| Look for | Clear means | Lesson |
| --- | --- | --- |
| Which ones follow | A and D follow. B and C don't | 2 |
| A counterexample | For B and C, a night without rain and a wet street is drawn or described. One picture serves both | 2 |
| "Only if" | "It rained last night only if the street is wet this morning." "The street is wet only if it rained" is the converse, and counts as missing | 1 |

Belief to catch: "B is right because rain is what makes streets wet." Open lesson 2 with it.

### Board 2: All, some, and a missing key (lessons 3 and 4)

| Look for | Clear means | Lesson |
| --- | --- | --- |
| Tickets and the opposite | It doesn't follow, with a drawing where the stamped balcony tickets aren't Friday ones. The opposite is "some Friday ticket has no stamp". "No Friday ticket has a stamp" counts as missing | 4 |
| Steps that name what they use | Not in the hall, so not in the coat. Not in the coat, so in the bag. Each says which statements it used. The rule's formal name isn't needed yet | 3 |
| Doors | Separate keys for each door block the first direction. The other way round it does follow | 4 |

### Board 3: A rattle and some umbrellas (lesson 5)

| Look for | Clear means |
| --- | --- |
| The parcel | About 8%, from 9 of 108 or the same thing in odds. A first guess near 90% is what the board is built to show, so it isn't marked against the working |
| Umbrellas | At least a common cause (rain), plus one of: late buses make people bring umbrellas, or chance or picked days |
| "Usually" | The dry street no longer settles it. How sure depends on three rates: how often it rains, how often the street is dry after rain, and how often it's dry after a night with none. "It probably didn't rain" alone is partly there |

### Board 4: The missing piece (lesson 6)

| Look for | Clear means |
| --- | --- |
| A general rule in the middle | It would cover other mornings: "a wet street in the morning usually means it rained". "If the street is wet today, it rained last night" counts as missing |
| Support for the rule, kept apart from it | Past wet mornings and what caused them. More detail about this one street is grounds, not backing |
| A claim cut to size, with an exception | "Probably", and something that leaves the fact and the rule standing: the street cleaner came through |

### Board 5: Four objections (lessons 7 and 8)

| Look for | Clear means | Lesson |
| --- | --- | --- |
| A and D placed | A lands on the fact. D asks why anybody should believe the rule | 7 for A, 8 for D |
| B told apart from C | B breaks the step here: this reason goes, and cycling could still be right. C leaves the reason standing and adds one against | 7 |
| Replies that differ | A: check what happened on those days. B: find a way round the roadworks, or another reason. C: weigh the two. D: give backing | 7 for A to C, 8 for D |

Cycling anyway for a different reason is a sound reply to B. So is "borrow a bike" for C.
D can be answered with facts: "Sam switched for the gym and the shops and stopped being late". That's backing.

## Checks

A check passes when everything here is clear.

**1. The fairground sign.** An if-then forbids only P without Q. The sign: if a child rides, an adult is with them; if anybody rides, the gate is shut. Turning a child away doesn't break it, because both parts are requirements. A shut gate is necessary and not sufficient. So is an adult, for a child. A promise needs the other direction: "if a child has an adult with them and the gate is shut, the child can ride".

**2. The car that won't start.** The rule forbids "flat battery, starts". This morning rules out both "starts" situations. Two survive, so it doesn't follow. The deciding one is "battery fine, won't start". Converse: if the car won't start, the battery is flat. Contrapositive: if the car starts, the battery isn't flat. The driver needs the converse, which is doubtful, because an empty tank does the same. With the added premises the conclusion follows by itself: flat or empty, not empty, so flat. The valid argument needs a false premise.

**3. Who left the window open?** A: Ana was last. B: Ben was last. S: the alarm was set. L: the light is red. W: the window is open.

| Line | Statement | Rule |
| --- | --- | --- |
| 1 | A or B | premise |
| 2 | If A, then S | premise |
| 3 | If S, then L | premise |
| 4 | Not L | premise |
| 5 | If B, then W | premise |
| 6 | Not S | modus tollens, 3 and 4 |
| 7 | Not A | modus tollens, 2 and 6 |
| 8 | B | disjunctive syllogism, 1 and 7 |
| 9 | W | modus ponens, 5 and 8 |

Hypothetical syllogism on 2 and 3 first is just as good. Question 3 is the conditional proof in lesson 3. In question 4 the step affirms the consequent: line 5 runs from Ben to the window, and an open window could have another cause. Ben was last, but for the reason in lines 6 to 8.

**4. The library books.** Opposites: some F isn't G; no F are G; some F are G. Question 2 follows. Take an old book on the top shelf. It can't be borrowed. Every map can be, so it isn't a map. Question 3 doesn't follow: there may be no maps, or every map may be old. For question 4, "each reader has some favorite, maybe a different one each" and "one book is everybody's favorite". The second implies the first. To refute question 5, find one map that can't be borrowed.

**5. The leak alarm.** Odds after = odds before × (hit rate ÷ false alarm rate). Of 1,000 homes, 50 leak and 40 of those sound. 950 don't and 190 of those sound. 40 ÷ 230 = 17%. In odds, 5 to 95 times 4 is 20 to 95, the same. A second alarm: 80 to 95, so 80 ÷ 175 = 46%. Not independent: the same steam or the same maker's fault sets off both, so the second adds less and the answer stays nearer 17%. If only the hits are shared, the answer goes up instead. Credit that if it's argued. The other ways: people with leaks buy alarms; old pipes lead to both; chance, or alarms finding leaks that other homes never notice.

**6. Four thousand reviews.** Six parts from memory: claim, grounds, warrant, backing, qualifier, rebuttal. The warrant covers other restaurants: "a place with that many good reviews usually serves a good dinner". Backing would be how dinners at such places turned out. Without it, "possibly" on the course's own scale. To make it valid, add "every restaurant with 4,000 good reviews serves a good dinner every time", which nobody should believe. The rebuttal is something like a new chef since the reviews. "Good" may be challenged as too vague, and that counts.

**7. A new goalkeeper.** From memory, A on the grounds, B on the step, C on the claim. The warrant is general: "a team that keeps losing usually needs a better goalkeeper". Grounds: "one of the two was a draw". Undercut: "the team lost both one nil and never had a shot", so losing doesn't point to the goalkeeper. Rebut: "this goalkeeper has saved more shots than any other in the league". What's left differs each time. The two questions: field (a striker isn't a judge of goalkeeping, though this can be argued) and evidence (what do they base it on?). Reliability is fair too if the striker has a stake.

**8. Close the street.** Linked: nothing is left. Convergent: the other reason still counts. Chain: nothing gets through. The map: park shut, so children have nowhere to play, so close the street is a chain. Two nearby streets converge with it. "Inconvenient" rebuts, and parking around the corner answers part of it. Missing warrants: a street should make room for play when there's nowhere else; what worked on those streets would work here; no complaints means it worked. The last one is the usual weak spot, because people may not have known where to complain. The case against must be one a supporter would call fair, such as a neighbor who can't walk far. The verdict carries a qualifier and one fact that could change it.

## Review board

1. Not valid: visitors may also get in free. It may be a strong argument, depending on how many who get in free are members. "Neither" is right if they say there's no information on that.
2. No. The cook is in, from the first and third statements. The "or" allows both, so the sign may still say closed. It needs something like "if the cook is in, the sign doesn't say closed".
3. Assume the parcel came. Then it's at the door or with the neighbor. It isn't at the door, so it's with the neighbor. It isn't. Contradiction, so it didn't come.
4. It doesn't follow. The taken seats by the window may all be bad ones.
5. Of 1,000 keys, 20 are bad and 18 of those are flagged. 980 are good and about 39 of those are flagged. 18 ÷ 57.2 = 31%. In odds, 2 to 98 times 22.5.
6. Induction. Ask how many started, because those who didn't finish aren't in the count.
7. Some room has no window that opens.
8. The first has a false premise and a conclusion that must follow from it. The second leaves a counterexample possible and unlikely.

Marks by lesson: 1 is 2 and 5. 2 is 1 and 3. 3 is 3. 4 and 7 are 4. 5 and 6 are 5. 8 is 2 and 5.

## Final project

Use the table on the page. Mark the structure, not whether the verdict is one you share.
Ask one question back about the weakest part. If nothing changed between the first claim and the
verdict, ask what would have had to turn up to change it.
