# SENG-105: Running software

<!--
Purpose: What SENG-105 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: seng-105-readme
Update trigger: when a lesson, an exercise, a model or a source changes
Last updated: 2027-01-02
-->

The late fee is live, and your team answers for Billing day and night. For people who look after a
service, with or without an operations team. One story runs from March, three months after it went live, into the summer: quiet weeks of
deciding what to watch, a Monday when a ten-second stop lasted forty minutes, a night when 1,140 older
invoices were charged twice, and the work of staying ahead.

Ten lessons, two mixed reviews and a project. Every lesson has tactical and strategic exercises.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/SENG-105/)

The look and writing rules are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

| # | Lesson | Core concept | To operate |
| --- | --- | --- | --- |
| | **Is Billing working?** | | |
| 1 | What working means to customers | SLI, SLO, error budget | Use up an allowance |
| 2 | Seeing what happened inside | Percentiles. Metric, trace, log | Which figures notice slow pages |
| 3 | Deciding when to wake somebody | Precision, burn rate | Three alert rules |
| | **What do we do when it fails?** | | |
| 4 | When a short fault becomes a long one | Retries, metastable failure, retry budget | A simulated service |
| 5 | Acting before you know the cause | Mitigation, lead, hands and voice | Try it first, or look first |
| 6 | Learning from what happened | Contributing factors, hindsight, strong actions | Report or judgment. Average repair time (fold) |
| | Review 1 | Lessons 1 to 6, mixed | |
| | **How do we stay ahead?** | | |
| 7 | What an attacker could do to Billing | Trust boundary, threat model, broken access control, least privilege | |
| 8 | Which security flaws to fix first | Severity, KEV, EPSS, reachability, a repair rule with dates | Choose three of eight flaws in Billing's own image |
| 9 | Repeated work and nights on call | Toil, load per person | When a program pays back |
| 10 | Knowing when Billing will run out of room | Headroom | Months until it runs out |
| | Review 2 | The whole course, mostly 7 to 10 | |
| | Project | A reliability review of one service, and one proposal | |

## Checked against university courses

Topics were compared with the published syllabi of
[Carnegie Mellon 17-636, DevOps: Engineering for Secure Development and Deployment](https://mse.s3d.cmu.edu/0_documents/syllabi/fa2025/17636.pdf) (fall 2025) and
[University of Chicago MPCS 56550, Introduction to DevOps](https://mpcs-courses.cs.uchicago.edu/2025-26/winter/courses/mpcs-56550-1) (winter 2026).
Measurement and monitoring, service levels and error budgets, incident response, on-call, secrets and
vulnerability work are in one or both, and are here.

Left out on purpose:

- **Containers, Kubernetes, cloud networking and infrastructure as code.** They're most of both courses, they're tools, and they change. The lessons hold whatever runs underneath. Lesson 8 says what a container image is, and no more.
- **Pipelines, canaries and database changes.** [SENG-104](../SENG-104/) teaches them.
- **Chaos engineering and disaster recovery.** Only the two recovery targets and practicing a restore are here (lesson 5, in a fold). A full treatment needs a course of its own.
- **Queueing theory.** SENG-104 lesson 1 has it. Lesson 4 here simulates one queue.
- **Products for monitoring and paging.** None is taught.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |

The working files (body, code, notes, `verify.cjs` for the figures, `samples.cjs` for the code samples,
`grants.sh` for lesson 7's SQL) are kept with the drafts and aren't published.
