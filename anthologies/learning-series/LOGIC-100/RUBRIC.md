# LOGIC-100: marking guide

<!--
Purpose: What a marker looks for on each board, check, the review board and the projects.
Status: draft
Owner: zo
Human id: logic-100-rubric
Update trigger: when a board or check changes, or a photo shows a good answer this guide missed
Last updated: 2026-12-28
-->

**Zo: this file gives the answers. Read it after your photo is posted.**

How to mark, and what each result leads to, is in the [course guide](../COURSE-GUIDE.md).
Answers to the lessons' problems are on the page itself, closed under each problem.

## Boards

### Board 1: Four arguments (lessons 1 and 2)

| Look for | Clear means | Lesson |
| --- | --- | --- |
| Which ones follow | A and D follow. B and C don't | 2 |
| A counterexample | For B and C, a client who's staying and whose usage has dropped, such as a quiet season. One picture serves both | 2 |
| "Only if" | "A client is leaving only if their usage has dropped." "Usage drops only if the client is leaving" is the converse, and counts as missing | 1 |

Belief to catch: "B is right because leaving is what makes usage drop." Open lesson 2 with it.

### Board 2: Contracts, an approval and a signature (lessons 3 and 4)

| Look for | Clear means | Lesson |
| --- | --- | --- |
| Contracts and the opposite | It doesn't follow, with a drawing where the overseas contracts with the clause aren't fourth-quarter ones. The opposite is "some fourth-quarter contract has no renewal clause". "No fourth-quarter contract has one" counts as missing | 4 |
| Steps that name what they use | Not in the log, so not with legal. Not with legal, so with finance. Each says which statements it used. The rule's formal name isn't needed yet | 3 |
| Signatures | A different manager for each department blocks the first direction. The other way round it does follow | 4 |

### Board 3: A flagged invoice and a training budget (lesson 5)

| Look for | Clear means |
| --- | --- |
| The invoice | About 8%, from 9 of 108 or the same thing in odds. A first estimate near 90% is what the board is built to show, so it isn't marked against the working |
| Training | At least a common cause, such as fast growth, plus one of: resignations create training for replacements, or chance or picked quarters |
| "Usually" | Steady usage no longer settles it. How sure depends on three rates: how many clients leave, how often usage is steady when they're leaving, and how often it's steady when they aren't. "They're probably staying" alone is partly there |

### Board 4: The missing piece (lesson 6)

| Look for | Clear means |
| --- | --- |
| A general rule in the middle | It would cover other clients: "a drop in usage usually means the client is leaving". "If this client's usage dropped, they're leaving" counts as missing. "Clients who are leaving use the product less" is board 1's rule and runs from the claim to the fact, so it's partly there. Open lesson 6 with the difference |
| Support for the rule, kept apart from it | Past clients whose usage dropped, and what they did. More detail about this one client is grounds, not backing |
| A claim cut to size, with an exception | "Probably", and something that leaves the fact and the rule standing: the client's busy season has just ended |

### Board 5: Four objections (lessons 7 and 8)

| Look for | Clear means | Lesson |
| --- | --- | --- |
| A and D placed | A lands on the fact. D asks why anybody should believe the rule | 7 for A, 8 for D |
| B told apart from C | B breaks the step here: this reason goes, and switching could still be right. C leaves the reason standing and adds one against | 7 |
| Replies that differ | A: check the order records. B: find a supplier with another route, or another reason. C: weigh the two. D: give backing | 7 for A to C, 8 for D |

Switching anyway for a different reason is a sound reply to B. So is "wait until the contract ends" for C.
D can be answered with facts: "we switched two other suppliers and the lateness stopped". That's backing.

## Checks

A check passes when everything here is clear.

**1. The site policy.** An if-then forbids only P without Q. The policy: if a contractor enters, an employee is with them; if anybody enters, they've signed in. Turning a contractor away doesn't break it, because both parts are requirements. Signing in is necessary and not sufficient. So is an employee, for a contractor. A guarantee needs the other direction: "if a contractor is with an employee and has signed in, they'll be admitted".

**2. The page that won't load.** The rule forbids "expired, loads". This morning rules out both "loads" situations. Two survive, so it doesn't follow. The deciding one is "certificate fine, won't load". Converse: if the page won't load, the certificate has expired. Contrapositive: if the page loads, the certificate hasn't expired. The engineer needs the converse, which is doubtful, because a database that's down does the same. With the added premises the conclusion follows by itself: expired or database down, not down, so expired. The valid argument needs a false premise.

**3. Who approved the payment?** A: Ana gave the approval. B: Ben gave it. S: her code was logged. L: the audit flag is on. W: the payment went out.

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

Hypothetical syllogism on 2 and 3 first is just as good. Question 3 is the conditional proof in lesson 3. In question 4 the step affirms the consequent: line 5 runs from Ben to the payment, and a payment could go out another way. Ben did approve it, but for the reason in lines 6 to 8.

**4. The file archive.** Opposites: some F isn't G; no F are G; some F are G. Question 2 follows. Take an old file that's archived. It can't be edited. Every template can be, so it isn't a template. Question 3 doesn't follow: there may be no templates, or every template may be old. For question 4, "each client has some account manager, maybe a different one each" and "one account manager looks after every client". The second implies the first. For question 5, find one template that can't be edited.

**5. The renewal alert.** Odds after = odds before × (hit rate ÷ false alarm rate). Of 1,000 clients, 50 will cancel and 40 of those trigger the alert. 950 won't and 190 of those trigger it. 40 ÷ 230 = 17%. In odds, 5 to 95 times 4 is 20 to 95, the same. A second alert: 80 to 95, so 80 ÷ 175 = 46%. Not independent: both read the same usage data, so a quiet month sets off both, the second adds less, and the answer stays nearer 17%. If only the hits are shared, the answer goes up instead. Credit that if it's argued. The other ways. Reversed: a client who has said they're leaving gets a retention call. Common cause: a price rise or an outage leads to both calls and cancellations. Chance or selection: a few odd quarters, or only the calls that went badly were recorded. Managers calling clients who already look at risk counts as either of the first two, if it's explained. "Your largest client" may have a different base rate, and saying so is a good sign.

**6. Four thousand reviews.** Six parts from memory: claim, grounds, warrant, backing, qualifier, rebuttal. The warrant covers other hotels: "a hotel with that many good reviews is usually a good place for a conference". Backing would be how conferences at such hotels turned out. Without it, "possibly" on the course's own scale. To make it valid, add "every hotel with 4,000 good reviews is a good place for a client conference", which nobody should believe. The rebuttal is something like: the reviews come from tourists, or the meeting rooms are being rebuilt. Noticing that guests review rooms and not conferences is the strongest answer.

**7. Two lost bids.** From memory, A on the grounds, B on the step, C on the claim. The warrant is general: "a company that keeps losing bids usually needs a better head of sales". Grounds: "one of the two was withdrawn by the client, not lost". Undercut: "both were lost on price, and finance sets the price", so losing doesn't point to the head of sales. "Two bids is too few to show a pattern" also undercuts. Rebut: "this head of sales has won more than anybody else in the region". What's left differs each time. The two questions: field (engineering isn't sales, though this can be argued) and evidence (what do they base it on?). Reliability is fair too if there's an old dispute.

**8. The four-day week.** Linked: nothing is left. Convergent: the other reason still counts. Chain: nothing gets through. The map: workload has grown, so people are exhausted, so move to four days is a chain. Treating the workload as the cause of an accepted fact, and exhaustion as the first reason, is also right. The two firms converge with it. "Hard to reach" rebuts, and the duty phone answers part of it. Missing warrants: exhaustion is best treated by fewer days, and not by less work; what worked at those firms would work here; no complaints means it worked. The last is an appeal to ignorance, because people may not have been asked. The case against must be one a supporter would call fair, such as the same workload squeezed into four longer days. The verdict carries a qualifier and one fact that could change it.

## Review board

1. Not valid: other firms may also be paid within 30 days. It may be a strong argument, depending on how many firms paid that fast are approved. "Neither" is right if they say there's no information on that.
2. No. The board agrees, from the first and third statements. The "or" allows both, so the budget may still be cut. It needs something like "if the board agrees, the budget isn't cut", or "if the project starts, the budget isn't cut".
3. Assume the transfer went through. Then it's in the main account or the reserve. It isn't in the main account, so it's in the reserve. It isn't. Contradiction, so it didn't go through.
4. It doesn't follow. The audited overseas projects may all be unprofitable ones.
5. Of 1,000 claims, 20 break the policy and 18 of those are flagged. 980 don't and about 39 of those are flagged. 18 ÷ 57.2 = 31%. In odds, 2 to 98 times 22.5.
6. Induction. Ask how many started, because those who didn't finish aren't in the count. "Worth it by what measure?" is a fair first question too.
7. Some team has no member who can approve leave.
8. The first has a false premise and a conclusion that must follow from it. The second leaves a counterexample possible and unlikely.

Marks by lesson: 1 is 2 and 5. 2 is 1 and 3. 3 is 3. 4 and 7 are 4. 5 and 6 are 5. 8 is 2 and 5.

## Projects

Use the tables on the page. Mark the structure, not whether the verdict is one you share.

**Project 1, claim audit.** An estimate marked as an estimate is clear. A false alarm rate nobody has ever measured is a finding, and often the figure worth getting. Ask for the note to be read by somebody who hasn't taken the course.

**Project 2, decision memo.** Ask three hard questions: one on the step that carries most, one that the best-informed opponent would ask, and one on what happens if the qualifier turns out wrong. If nothing changed between the first claim and the memo, ask what would have had to turn up to change it.
