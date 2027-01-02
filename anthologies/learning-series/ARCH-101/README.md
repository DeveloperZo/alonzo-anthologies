# ARCH-101: Interfaces and integration

<!--
Purpose: What ARCH-101 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-101-readme
Update trigger: when a lesson, an exercise or a source changes
Last updated: 2027-01-02
-->

How to make an exchange between two systems one you can trust: when no answer comes, when a request
arrives twice, and when one side has to change. For somebody with ten years of practice who designs,
owns or depends on interfaces between systems. Ten lessons with tactical and strategic exercises,
two reviews and a project on one real interface.

One project runs through all ten lessons. A company that sells workshop and office supplies has charged
31 customers twice, because a reply from Billing to Orders got lost. The reader repairs the exchange,
then takes the repair to the eleven other systems that call Billing.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-101/)

The approach, look and standard are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

Three questions hold the course together: What do the two systems expect of each other? (1 and 2) What
happens when an exchange goes wrong? (3 to 7) How do you shape and change an interface that others rely on? (8 to 10)
Each lesson keeps one or two ideas in the main line. Evidence, limits and side topics are in closed
folds under "Going deeper".

| # | Lesson | Main line | In the folds | Something to operate |
| --- | --- | --- | --- | --- |
| 1 | What Orders and Billing agreed | Shape, meaning, limits, time and failure. Hyrum's law | What not to promise | |
| 2 | What kind of message a charge is | Query, command, event. A command sent as news | A command and an event together, an experiment on events | |
| 3 | When no answer comes | Unknown outcomes, a record before the call, waiting times along a chain | Two generals, Little's law, deadlines | |
| 4 | Asking again without charging again | Idempotency keys, where they're stored and for how long | Code, the same key with other content | |
| 5 | When every system asks again | Repeats that multiply along a chain, GitHub's outage of August 2026, retry budgets | Backoff, two published examples | Failure rate, tries and systems |
| 6 | Sending work through a queue | At-least-once delivery, versions, backlog | Exactly once, partitions, poison messages, availability | Load and length of an outage |
| 7 | One order across several systems | Sagas, compensation, order of steps, semantic locks | Two-phase commit, the ordering rule, authorize and capture, cancelling an unanswered charge | |
|   | Review 1 | Lessons 1 to 7, on a license vendor | | |
| 8 | How much to ask for in one request | Trips and distance, what a larger request should hold, polling, push and bookmarks | Parallel calls | Trip time and number of orders |
| 9 | Changing an interface others use | Backward and forward, who goes first, two versions side by side | Old messages, translation, versioning studies | Old and new writers against old and new readers |
| 10 | Running an interface for years | Finding callers, consumer-driven contracts, brownouts, an ending that finishes | Notice periods, refusing a field, headers | |
|   | Review 2 | All ten, on payroll | | |
|   | Project: One real interface | What holds today, and a position for 12 to 18 months | | |

The sliders and the reader test compute their results on the page. Nothing in them is typed in.

## Checked against two university courses and a textbook

- [Carnegie Mellon 17-647](https://mse.s3d.cmu.edu/0_documents/syllabi/sp2023/17647-d4_ediss_2023.pdf), Engineering Data Intensive Scalable Systems (2023), is the nearest. It also covers interface design, timeouts and retries, messaging with dead letters, push and pull, and sagas. It builds systems on cloud services and adds gateways, NoSQL stores and migration. This course has more on contracts, compatibility and deprecation, which its weekly topics don't list.
- [MIT 6.5840](https://pdos.csail.mit.edu/6.824/schedule.html), Distributed Systems (2026), treats remote calls in one lecture and then goes inside replicated systems: Raft, linearizability, distributed transactions. That's the layer below this course.
- [Patterns for API Design](https://microservice-api-patterns.org/book) (Zimmermann and others) is a catalog of 44 patterns and 29 recurring decisions. Use it for more options than lessons 2, 8, 9 and 10 give. Only the book's own outline page was compared.

Left out on purpose:

- **Products and protocols.** REST against gRPC or GraphQL, gateways and service meshes. They change faster than the questions here, which apply to all of them.
- **Circuit breakers and bulkheads.** They protect quality attributes of a whole system. See [ARCH-103](../ARCH-103/).
- **Who owns which data, copies, CQRS and event sourcing.** See [ARCH-102](../ARCH-102/).
- **Expand and contract, and the outbox.** Taught in ARCH-100, [lesson 9](../ARCH-100/#lesson-9) and [lesson 8](../ARCH-100/#lesson-8).
- **Consensus and replication protocols.** Lesson 3 states one impossibility result, and stops there.
- **Authentication and other security.** Needs a course of its own.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |

Answers and results from readers are not stored here. This repo is public.
