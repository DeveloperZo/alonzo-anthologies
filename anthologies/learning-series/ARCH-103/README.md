# ARCH-103: Quality attributes

<!--
Purpose: What ARCH-103 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-103-readme
Update trigger: when a lesson is written or a source changes
Last updated: 2027-01-02
-->

How fast should a system be, how often may it be down, how well should it be protected, and what do you
give up for it? One project runs through the course. A national chain wants to buy through a supplier's order
platform, and its draft contract asks for commitments on speed, uptime and security. The lessons take the
clauses in turn, and the last one puts the answers together for Sales. It's for an engineer or engineering manager
with about ten years of practice. The company is invented, the same one as in the other ARCH courses.

Eleven lessons with tactical and strategic exercises, two reviews and a project.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-103/)

The approach and look are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

Three questions hold the course together: How fast, and with how much traffic? (1 to 3) What if a part
fails or is broken into? (4 to 7) What do you give up, and how do you show it works? (8 to 11)

| # | Lesson | Core concept | In the folds |
| --- | --- | --- | --- |
| 1 | A time limit for placing an order | Percentiles, a latency budget in time and misses | Averages, the evidence on delay |
| 2 | One page that waits for forty answers | Fan-out, the tail, hedged requests and their cost | Partial answers, sending every request twice |
| 3 | Room for half as much traffic again | Utilization and waiting, Little's law | M/M/1, Pollaczek-Khinchine, pooling, universal scalability |
|   | Review 1 | Lessons 1 to 3, mixed | |
| 4 | How many hours a year ordering is down | Hours per part, common-cause failure, failover that fails, an average against a promise for one year | The beta factor, outage studies, how often a year misses |
| 5 | Keeping one slow part from stopping the rest | Time limits, bulkheads, what to show instead | C# code, circuit breakers |
| 6 | An overload that outlasts its cause | Metastable failure, limits on retries, load shedding | Layered retries, when a stuck overload ends |
| 7 | What one stolen login can reach | Trust boundaries, STRIDE at one crossing, blast radius | Saltzer and Schroeder's principles |
| 8 | When one promise breaks another | What a request costs the other qualities, trade-offs | Fail open or closed, who pays by decision, what a second copy can do wrong |
| 9 | When the next step up isn't worth its price | Cost per hour avoided, compared with what an hour is worth | Hours that cost more, what's known about the price of reliability |
| 10 | Testing at the chain's full volume | Open and closed load, what a waiting test tool misses | Coordinated omission |
| 11 | What a passed test lets you promise | A check per promise, fault injection, confidence, what a pass leaves open | Evidence on fault injection, checks in the build |
|   | Review 2 | The whole course, mixed | |
|   | Project: What one of your own services can promise | What it can promise today, and in a year | |

Five drawings can be operated, and compute their results on the page: fan-out and a second copy (2), utilization (3),
redundancy with a shared cause (4), and recovery from overload (6).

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

- **Writing scenarios and running a trade-off review.** ARCH-100, lessons 2 and 12.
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
