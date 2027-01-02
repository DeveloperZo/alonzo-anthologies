# ARCH-103: Quality attributes

<!--
Purpose: What ARCH-103 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-103-readme
Update trigger: when a lesson is written or a source changes
Last updated: 2027-01-01
-->

How good does it have to be, and what will that cost you elsewhere? The course is about designing for
performance, availability and security, and about the collisions between them. It's for an engineer or
engineering manager with about ten years of practice. The systems in it are invented and plain.

Eight lessons with tactical and strategic exercises, two reviews and a project.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-103/)

The approach and look are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

Three questions hold the course together: How fast, and under what load? (1 to 3) What happens when a
part fails or is attacked? (4 to 6) What do you give up for it, and how do you know it works? (7 and 8)

| # | Lesson | Core concept |
| --- | --- | --- |
| 1 | Latency budgets | Time and misses per step, why percentiles don't add |
| 2 | The tail | Fan-out arithmetic, hedged requests and their cost, partial answers |
| 3 | Load and queues | Utilization and waiting, variability, Little's law, averages and percentiles, pooling, the universal scalability law |
|   | Review 1 | Lessons 1 to 3, mixed |
| 4 | Availability arithmetic | Series and redundant parts, common-cause failure, failover that fails |
| 5 | Containing failure | Timeouts, bulkheads, circuit breakers, load shedding, metastable failure |
| 6 | Security as structure | Trust boundaries, STRIDE on one flow, design principles, reach of a compromise |
| 7 | When qualities collide | What each decision spends, fail open or closed, cost per hour avoided |
| 8 | Showing that it holds | Coordinated omission, open and closed load, fault injection, what a pass leaves open |
|   | Review 2 | The whole course, mixed |
|   | Project: Quality case for one service | What it can promise today, and what it should promise in a year |

Four drawings can be operated, and compute their results on the page: fan-out (2), utilization (3),
redundancy with a shared cause (4), and recovery from overload (5).

## Checked against published courses

- [Carnegie Mellon 17-635, Software Architecture, 2025](https://mse.s3d.cmu.edu/courses/0_syllabi/17635-a3-software-architecture-2025-v1.0.pdf)
  gives performance, availability and scalability a class each, through scenarios and tactics. All three are
  here. Modifiability, patterns and documentation are in [ARCH-100](../ARCH-100/).
- [Carnegie Mellon 15-857, Analytical Performance Modeling](https://www.cs.cmu.edu/~harchol/Perfclass/class.html)
  builds up Markov chains, queueing networks and scheduling. This course takes Little's law, M/M/1, the
  effect of variability, and open against closed load, and states their assumptions without deriving them.
- Google's [Site Reliability Engineering](https://sre.google/sre-book/embracing-risk/) is the standard practice
  text on the price of reliability and on [cascading failures](https://sre.google/sre-book/addressing-cascading-failures/).
  Both subjects are here, with outage studies beside them.

Left out on purpose:

- **Writing scenarios and running a trade-off review.** ARCH-100, lessons 2 and 10.
- **Service level objectives in operation, monitoring, incidents.** [SENG-105](../SENG-105/).
- **Consistency models and replication.** [ARCH-102](../ARCH-102/). Idempotency is in [ARCH-101](../ARCH-101/), and zones and regions in [ARCH-105](../ARCH-105/).
- **Derivations, scheduling policies, networks of queues.** They change few decisions at this level.
- **Cryptography, secure coding and penetration testing.** The security here is structural and defensive.
- **Usability, safety and energy use.** Quality attributes too, and each needs its own course.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |

Nobody's answers are stored here. This repo is public.
