# ARCH-101: Interfaces and integration

<!--
Purpose: What ARCH-101 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-101-readme
Update trigger: when a lesson, an exercise or a source changes
Last updated: 2027-01-01
-->

Two systems agree today. Will they still agree when one fails or changes? For somebody with ten years
of practice who designs, owns or depends on interfaces between systems. Eight lessons with tactical and
strategic exercises, two reviews and a project on one real interface.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-101/)

The approach, look and standard are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

Three questions hold the course together: What exactly was promised? (1 and 2) What happens when a call
goes wrong? (3 to 6) How does a promise change once others rely on it? (7 and 8)

| # | Lesson | Core concept | Something to operate |
| --- | --- | --- | --- |
| 1 | The contract is more than the schema | Shape, meaning, limits, time and failure. Hyrum's law | |
| 2 | Choosing the shape of an exchange | Trips and distance. Query, command, event. Push or pull | Round trip and number of lines |
| 3 | The outcome you can't know | Unknown outcomes, the two generals, timeout budgets | |
| 4 | Retries and idempotency | Amplification, retry budgets, where a key is stored | Failure rate, tries and layers |
| 5 | Messages that repeat, overtake and wait | Delivery guarantees, order per key, backlog, poison messages | Load and length of an outage |
| 6 | Work that spans systems | Sagas, compensation, order of steps, semantic locks | |
|   | Review 1 | Lessons 1 to 6, on license provisioning | |
| 7 | Compatible changes | Backward and forward, release order, second versions | Old and new writers against old and new readers |
| 8 | Governing interfaces over years | Consumer-driven contracts, deprecation, refusing a field | |
|   | Review 2 | All eight, on payroll | |
|   | Project: Interface dossier | What holds today, and a position for 12 to 18 months | |

The sliders and the reader test compute their results on the page. Nothing in them is typed in.

## Checked against two university courses and a textbook

- [Carnegie Mellon 17-647](https://mse.s3d.cmu.edu/0_documents/syllabi/sp2023/17647-d4_ediss_2023.pdf), Engineering Data Intensive Scalable Systems (2023), is the nearest. It also covers interface design, timeouts and retries, messaging with dead letters, push and pull, and sagas. It builds systems on cloud services and adds gateways, NoSQL stores and migration. This course has more on contracts, compatibility and deprecation, which its weekly topics don't list.
- [MIT 6.5840](https://pdos.csail.mit.edu/6.824/schedule.html), Distributed Systems (2026), treats remote calls in one lecture and then goes inside replicated systems: Raft, linearizability, distributed transactions. That's the layer below this course.
- [Patterns for API Design](https://microservice-api-patterns.org/book) (Zimmermann and others) is a catalog of 44 patterns and 29 recurring decisions. Use it for more options than lessons 2, 7 and 8 give. Only the book's own outline page was compared.

Left out on purpose:

- **Products and protocols.** REST against gRPC or GraphQL, gateways and service meshes. They change faster than the questions here, which apply to all of them.
- **Circuit breakers and bulkheads.** They protect quality attributes of a whole system. See [ARCH-103](../ARCH-103/).
- **Who owns which data, copies, CQRS and event sourcing.** See [ARCH-102](../ARCH-102/).
- **Expand and contract, and the outbox.** Taught in [ARCH-100, lesson 7](../ARCH-100/#lesson-7), and linked from here.
- **Consensus and replication protocols.** Lesson 3 states one impossibility result, and stops there.
- **Authentication and other security.** Needs a course of its own.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |

Answers and results from readers are not stored here. This repo is public.
