# ARCH-105: Deployment Architecture

<!--
Purpose: What ARCH-105 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-105-readme
Update trigger: when a lesson is written or a source changes
Last updated: 2027-01-01
-->

The code is modular. How many pieces should ship, where should they run, and who pays for that?
For engineers and engineering managers with about ten years of practice. Eight lessons, two reviews and a project.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-105/)

The approach and look are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

Three questions hold the course together: How many pieces? (1 to 3) Where do they run, and who
shares them? (4 to 6) What does it cost to keep? (7 and 8)

| # | Lesson | Core concept |
| --- | --- | --- |
| 1 | Modules are not deployment units | Process, build and data lines; the modular monolith; six reasons to split |
| 2 | One service or many | Partial failure, versions and upkeep, set against held releases |
| 3 | Finding the cut | Change coupling, transactions, small samples, the distributed monolith |
|   | Review 1 | Lessons 1 to 3, mixed |
| 4 | What to run it on | Break-even of functions and containers, cold starts, the work that stays with you |
| 5 | Tenancy and blast radius | Silo, pool and bridge; caps, cells, shuffle sharding |
| 6 | Regions and recovery | RPO and RTO on a clock, distance, active-passive and active-active, residency |
| 7 | Platforms, buying and lock-in | Platform break-even by teams, exit cost |
| 8 | The bill as a design input | Unit cost, fixed and marginal cost, commitments, people's time |
|   | Review 2 | All eight, mixed |
|   | Project: Deployment review | The facts about a system you run, and a position for 18 months |

Lessons 3 to 6 each have something to operate: a cut tested on twelve changes, a cost break-even, a
shuffle sharding calculator, and the delay that distance sets. The page computes the results from the formulas in the lesson.

## Checked against university courses

- [Carnegie Mellon 17-636, DevOps: Engineering for Secure Development and Deployment, Fall 2025](https://mse.s3d.cmu.edu/0_documents/syllabi/fa2025/17636.pdf).
  It covers virtualization, containers, networking, cloud, pipelines, design options, service mesh and disaster recovery.
  The design options, containers, cloud and recovery are here. Its textbook is Bass and Klein, *Deployment and Operations for Software Engineers*.
- [University of Maryland ENPM 818N, Cloud Computing, Spring 2025](https://mage.umd.edu/sites/oaee.umd.edu/files/syllabi/ENPM818N%202501%20Syllabus.pdf).
  It covers infrastructure and virtualization, networking and security, storage, databases, microservices, performance and migration.
  Microservices and the choice of infrastructure are here.

Neither schedule lists tenancy, lock-in or unit cost as a topic. They're here because they decide
many deployments in practice.

Left out on purpose:

- **Pipelines, flags and release practice.** SENG-104 teaches them.
- **Observability, service levels and incidents.** SENG-105 teaches them.
- **Interfaces, retries and messaging.** [ARCH-101](../ARCH-101/).
- **Storage and consistency models.** [ARCH-102](../ARCH-102/).
- **Availability arithmetic.** [ARCH-103](../ARCH-103/).
- **Moving from the old arrangement to the new one.** [ARCH-104](../ARCH-104/).
- **Virtualization, container networking and service mesh.** They're how a choice is carried out. Any provider's documentation covers them, and they change often.
- **One provider's products and price list.** Prices on the page are round and illustrative.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |

Results are not stored here. This repo is public.
