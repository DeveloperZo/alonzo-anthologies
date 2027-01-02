# ARCH-102: Data Architecture

<!--
Purpose: What ARCH-102 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-102-readme
Update trigger: when a lesson is written, an exercise changes, or a source changes
Last updated: 2027-01-02
-->

One customer phones, and three systems show three balances. Which is right, and can the data be arranged
so that the question has an answer? The course is for an engineer or manager with about ten years of
practice. It follows one project in one invented company, which sells workshop and office supplies to
businesses, from the phone call to keeping the data for years.

Ten lessons, two reviews and a closing project, each with tactical and strategic parts. The main line of a
lesson carries only what the balance problem needs. Formal definitions, product differences, evidence
and limits are in closed folds under "Going deeper".

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-102/)

The approach and look are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

Three questions hold the course together: What does the customer owe, and who says so? (1 and 2) Why do
the screens differ? (3 to 6) How do we keep the answer over the years? (7 to 10)

| # | Lesson | Main line | In the folds | To operate |
| --- | --- | --- | --- | --- |
| 1 | What a balance says, and when it was true | Valid and transaction time, what a table claims | Bitemporal tables, identity and merging, unique and NULL | Two date sliders |
| 2 | Who decides what a customer owes | System of record, single writer, one fact split in two | Shared databases compared, reference data | |
| 3 | Two agents on one account at the same moment | Lost update, isolation level, one-statement repair | Version numbers, why tests miss it | An interleaving stepper |
| 4 | Two credits that break a limit together | Write skew, lock or serializable | Snapshot isolation, what level names mean in real products, lock code | The stepper again, twice |
| 5 | When agents can't see the credit they just gave | Replication lag, read your writes | Other session guarantees, linearizability, quorums, CAP, PACELC | |
| 6 | How old may a saved balance be? | Lifetime against staleness, invalidation, who may act on a copy | The formula, invalidation races, stampede | Lifetime sliders |
|   | Review 1 | Lessons 1 to 6, mixed, on machine hire | | |
| 7 | Keeping the history behind a balance | Logs and positions, dual writes | Ordering, rebuilding, event sourcing | |
| 8 | Reports, and three numbers called revenue | Row and column layout, defining a number | Compression, lakehouse, data mesh | |
| 9 | Changing a table while people use it | Expand and contract | Lock traps, exit cost | |
| 10 | When a customer asks to be erased | Where copies live, retention and erasure | Crypto-shredding, deadlines | |
|   | Review 2 | All ten, mixed, on energy metering | | |
|   | Project: One number, traced and decided | A disputed number, repaired this month and decided for two years | | |

The stepper and the sliders compute their results in the page, from a small versioned store
and from the formula in lesson 6's folds.

## Checked against university courses and the standard text

Topics were compared with the published schedules of
[Carnegie Mellon 15-445, fall 2025](https://15445.courses.cs.cmu.edu/fall2025/schedule.html) and
[MIT 6.5830, spring 2026](https://dsg.csail.mit.edu/6.5830/sched.php), and with the chapter list of
Kleppmann and Riccomini, [Designing Data-Intensive Applications, 2nd edition, 2026](https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/).

| Subject | CMU 15-445 | MIT 6.5830 | Kleppmann and Riccomini | Here |
| --- | --- | --- | --- | --- |
| Data models and schema design | Relational model, SQL | Yes, with normalization | Chapter 3 | Lesson 1 |
| Concurrency and isolation | Four lectures | Two lectures | Chapter 8 | Lessons 3 and 4 |
| Replication and consistency | Distributed databases | Eventual consistency | Chapters 6 and 10 | Lesson 5 |
| Column storage and analytics | Storage models | OLAP and column stores | Chapter 4 | Lesson 8 |
| Logs as a way to integrate | As recovery | As recovery | Chapter 12 | Lesson 7 |
| Changing a schema in use | | | Chapter 5 | Lesson 9 |

Ownership of facts, valid and transaction time, metric definitions, and erasure don't appear as topics
in the two course schedules. They are here because they decide most arguments about data at work.

Left out on purpose:

- **How a database works inside:** storage engines, buffer pools, query optimization, recovery. The
  courses above teach them well, and the reader chooses databases more often than they build one.
- **Normal forms.** The reader has met them. Lesson 1 asks what a schema claims about the business instead.
- **Consensus protocols, distributed commit and sharding algorithms.** Named where they bear on a decision.
- **Stream processing** beyond ordering, replay and positions.
- **Messages, idempotency keys and the outbox.** [ARCH-101](../ARCH-101/) has them.
- **Moving a system off its old store.** [ARCH-104](../ARCH-104/) has replacement. Lesson 9 covers one
  column changing under load.
- **Access control and encryption.** They need a course of their own.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |
| README.md | This file |

Nobody's answers or results are stored here. This repo is public.
