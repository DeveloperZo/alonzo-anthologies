# SENG-104: Delivery

<!--
Purpose: What SENG-104 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: seng-104-readme
Update trigger: when a lesson, an exercise or a source changes
Last updated: 2027-01-02
-->

How a finished change reaches customers safely, and how to tell whether delivery is getting better.
It follows one change, a 2% late fee on overdue invoices, from a developer's branch to the customers of an
invented company's order platform, and then the next changes after it.

Eight lessons, two mixed reviews and a project.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/SENG-104/)

The look and the writing rules are in the [course guide](../COURSE-GUIDE.md).

## Lessons

| # | Lesson | Where the story is | Core concept |
| --- | --- | --- | --- |
| | **How does a change get in?** | | |
| 1 | Why a finished change waits | The fee waits three weeks for a release | Little's law, release size against fixed cost |
| 2 | Merging two people's work | The fee meets a colleague's change | Three-way merge, conflict and semantic conflict |
| 3 | Building and checking a release | The main line becomes a program | Continuous integration, build once, which checks come before a merge, continuous delivery and deployment |
| | **How does it reach customers safely?** | | |
| 4 | Installing a change and switching it on | A week before launch, the fee goes onto the servers with nobody on its list | Deploy and release, feature flags, Knight Capital |
| 5 | Starting with a few customers | December 2: who is charged first, and what the first mornings show | Canary, what a trial can show, control group, shadow run |
| | Review 1 | | Lessons 1 to 5 |
| 6 | Changing stored data | Three months on: the invoice table moves to cents | Expand and contract, backfill, going back |
| 7 | The libraries you depend on | A customer asks about a flawed library | Lock files, SBOM, provenance, Log4j and xz |
| | **Is delivery getting better?** | | |
| 8 | Measuring delivery | A year on: 4 failures in 20, then 2 in 20 | DORA's measures, chance, recounting |
| | Review 2 | | The whole course |
| | Project | | A release plan for a real change, and a proposal to a named person |

Side issues are in closed folds under "Going deeper". No lesson or exercise needs one, unless the exercise is marked "Deeper".

## Checked against university courses

Topics were compared with two published course pages:
[Carnegie Mellon 17-636](https://mse.s3d.cmu.edu/0_documents/syllabi/fa2025/17636.pdf) (DevOps, fall 2025), and
[Waterloo CS 489](https://cs.uwaterloo.ca/~s4mcinto/courses/CS489/1241/) (Software Delivery, winter 2024).
Version control, build systems, integration pipelines, deployment strategies, measurement and
security of the pipeline are in one or both, and are here. Batches, changes to
stored data and the statistics of a trial get more room here than those outlines give them.

Left out on purpose:

- **Virtual machines, containers, networking and cloud services.** Both courses teach them. They're
  platforms that change quickly, and the decisions here hold on any of them. Infrastructure as code gets one fold in lesson 3.
- **Service mesh and disaster recovery.** They belong to architecture and to running the service.
- **Service levels, alerts and incidents.** They're in [SENG-105](../SENG-105/).
- **Flaky tests and test levels.** They're in [SENG-102](../SENG-102/).

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. Every simulation runs in it |
