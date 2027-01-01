# ARCH-102: Data Architecture

<!--
Purpose: What ARCH-102 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-102-readme
Update trigger: when a lesson is written, an exercise changes, or a source changes
Last updated: 2027-01-01
-->

Three systems show three balances for one customer. Which is right, and who says so? The course is
for an engineer or manager with about ten years of practice, and works in a generic order and
billing platform. It covers the structure of data between components: what it claims, who owns it,
who sees it when, and what is left when the software goes.

Eight lessons, two reviews and a closing project, each with tactical and strategic parts.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-102/)

The approach and look are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

Three questions hold the course together: What is true, and who owns it? (1 and 2) Who can see what,
and when? (3 to 5) How does the data outlive the design? (6 to 8)

| # | Lesson | Core concept | To operate |
| --- | --- | --- | --- |
| 1 | The model as a set of claims | Identity, cardinality, NULL, valid and transaction time, constraints | Two date sliders over one ledger |
| 2 | Ownership and system of record | One writer for each fact, reference data, shared databases | |
| 3 | Transactions and isolation | Lost update, write skew, what level names mean in real products | An interleaving stepper |
| 4 | Replicas and consistency | Session guarantees, linearizability, quorums, CAP, PACELC | |
| 5 | Caches and derived data | Miss load, staleness, stampede, invalidation races | Cache lifetime sliders |
|   | Review 1 | Lessons 1 to 5, mixed, on machine hire | |
| 6 | Logs, events and change capture | Dual writes, replay, ordering, event sourcing and its costs | |
| 7 | Operations and analytics | Row and column layout, metric definitions, data mesh | |
| 8 | Data that outlives its code | Expand and contract, retention and erasure, exit cost | |
|   | Review 2 | All eight, mixed, on energy metering | |
|   | Project: One number, traced and decided | A disputed number, repaired this month and decided for two years | |

The stepper and the cache sliders compute their results in the page, from a small versioned store
and from the formula in lesson 5.

## Checked against university courses and the standard text

Topics were compared with the published schedules of
[Carnegie Mellon 15-445, fall 2025](https://15445.courses.cs.cmu.edu/fall2025/schedule.html) and
[MIT 6.5830, spring 2026](https://dsg.csail.mit.edu/6.5830/sched.php), and with the chapter list of
Kleppmann and Riccomini, [Designing Data-Intensive Applications, 2nd edition, 2026](https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/).

| Subject | CMU 15-445 | MIT 6.5830 | Kleppmann and Riccomini | Here |
| --- | --- | --- | --- | --- |
| Data models and schema design | Relational model, SQL | Yes, with normalization | Chapter 3 | Lesson 1 |
| Concurrency and isolation | Four lectures | Two lectures | Chapter 8 | Lesson 3 |
| Replication and consistency | Distributed databases | Eventual consistency | Chapters 6 and 10 | Lesson 4 |
| Column storage and analytics | Storage models | OLAP and column stores | Chapter 4 | Lesson 7 |
| Logs as a way to integrate | As recovery | As recovery | Chapter 12 | Lesson 6 |
| Changing a schema in use | | | Chapter 5 | Lesson 8 |

Ownership of facts, valid and transaction time, metric definitions, and erasure don't appear as topics
in the two course schedules. They are here because they decide most arguments about data at work.

Left out on purpose:

- **How a database works inside:** storage engines, buffer pools, query optimization, recovery. The
  courses above teach them well, and the reader chooses databases more often than they build one.
- **Normal forms.** The reader has met them. Lesson 1 asks what a schema claims about the business instead.
- **Consensus protocols, distributed commit and sharding algorithms.** Named where they bear on a decision.
- **Stream processing** beyond ordering, replay and positions.
- **Messages, idempotency keys and the outbox.** [ARCH-101](../ARCH-101/) has them.
- **Moving a system off its old store.** [ARCH-104](../ARCH-104/) has replacement. Lesson 8 covers one
  column changing under load.
- **Access control and encryption.** They need a course of their own.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |
| README.md | This file |

Nobody's answers or results are stored here. This repo is public.
