# LOGIC-100: The argument model

<!--
Purpose: What LOGIC-100 covers, where it lives, how to change it, and the sources behind it.
Status: draft
Owner: zo
Human id: logic-100-readme
Update trigger: when a chapter, the interactive or a source changes
Last updated: 2026-12-26
-->

Written for an architect and engineering manager who last took intro logic
in 2012. All examples in it are invented.

- **Read it:** [the board](https://claude.ai/artifact/SJx8PvP45q7tGdFBLai5Mm), one page per chapter (private to Zo)
- **Try it:** [the bridge](https://claude.ai/artifact/NztM1CaCxktbuqkENAvv2A), also embedded in chapter 7

## Chapters

| # | Chapter | What it gives you |
| --- | --- | --- |
| 1 | Arguments | Propositions, premises, conclusion |
| 2 | If-then | Connectives as boolean operators, and the one false row |
| 3 | Valid forms | Modus ponens and tollens beside their two look-alikes |
| 4 | Valid vs sound | What deduction covers, and where it stops |
| 5 | Toulmin basics | Grounds, warrant, claim |
| 6 | Full Toulmin | Backing, qualifier, rebuttal |
| 7 | The bridge | Take parts away and see which claims still hold |
| 8 | Pushing back | Three kinds of challenge and the answer each needs |
| 9 | Arguments stack | What happens when someone doubts the warrant |
| 10 | Practice | Finding hidden warrants, with three exercises |

## Files

| File | What it is |
| --- | --- |
| [bridge.html](bridge.html) | Source of the interactive. One self-contained page; opens from disk |
| [board.json](board.json) | Snapshot of the board, without anything typed into it later. The live board is the working copy |

## Colours

Blue is a fact or premise, green a conclusion, orange a part Toulmin adds,
pink a mistake. The bridge uses pink only for its closed gate.

## Sources

- Stephen Toulmin, *The Uses of Argument* (1958), [excerpt](https://iphils.uj.edu.pl/~a.trybus/classes/ct/The.Uses.of.Argument.Excerpt.pdf): whether facts and rules should share the name "premiss" (page 89 in that edition), warrants as "bridges" (page 91), qualifier and rebuttal (page 93).
- David Hitchcock, [Toulmin's Warrants](https://rozenbergquarterly.com/issa-proceedings-2002-toulmins-warrants/?print=pdf): a warrant is a rule, not a premise; "data" in 1958, "grounds" in the later textbook.
- Bart Verheij, [2005 paper on Toulmin's scheme](https://www.ai.rug.nl/~verheij/publications/pdf/toulmin2005.pdf): backing matters once a warrant is challenged (page 357); some warrants must go unchallenged (note 10).
- Bart Verheij, [2009 chapter](https://www.ai.rug.nl/~verheij/publications/pdf/toulmin2009.pdf): Pollock's rebutting and undercutting defeaters (page 229), five points of attack (page 235).

The strengths in the bridge (possibly, probably, certainly) are a teaching
scale. Toulmin gives no formula for them.
