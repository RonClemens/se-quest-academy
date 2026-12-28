# SRR course migration

Source: `SETR_Trng/SRR` (14 lessons, 2 appendices, quiz), with topics compared against the SRR entry in `SoYouWantSETRs` and document timing taken from the SE Workbench.
Status: **not yet reviewed by a subject-matter expert.** An AI session wrote it. `meta.reviewed` is empty on every document.

## What came across

| Source | Here |
|---|---|
| Lessons 1 to 10, 13, 14 | `srr-intro` to `srr-technology`, `srr-exit`, `srr-summary`. Lesson 5 became two: `srr-good-requirements` and `srr-closed-box` |
| Appendix A.1 (three baselines) | The functional part is in `srr-functional-baseline`. The other two are taught in the PDR and CDR courses |
| Appendix A.2 (SRR, PDR and CDR compared) | `srr-requirement-grows` |
| Lesson 11, failure modes KO-1 to KO-10 | Ten `ko-srr-*` boss exercises |
| Lesson 12, six requirements rated on four questions | `rate-a-system-requirement` |
| Entry and exit criteria | `reference/setr/setr-srr.json` and two lessons |
| None (shared lifecycle series) | `srr-every-role`, **generated** by `tools/role-lessons.mjs`. Do not edit it by hand |
| None | **New:** 44 knowledge check questions, 3 quests, 6 idea cards, the track tiers and the capstone |

The rules are the same as for the other courses: own wording, references only, no program detail, the made-up **Pump Test Stand** as the example, and `guidance` alternatives where a lesson leans on a guide. All numbers in the lessons are invented for the example.

The SRR is now the first course, so some shared parts moved to start there: the idea cards `setr-sequence`, `entry-criteria` and `technology-readiness` build on `srr-purpose`, and the starter quest "Find your way" points to the SRR instead of the SSR.

## Owner decisions applied

- The configuration management plan is **approved before the first review** (2026-12-28). The source asked only for a draft at the SRR. The role table shows it as "approved before the review", taken from the catalog's `decided` entry.
- The functional baseline is **approved at SFR exit** (2026-12-28).
- The system specification is **approved to exit the SRR** (2026-12-28). The Workbench has it final at the SFR.
- There is **no formal technology readiness minimum** at the SRR (2026-12-28).
- Everything is event-driven. The source's fixed counts of days for sending documents were left out. The lesson says "early enough to read".

## Where the source and the course differ

References for each decision, with pages, are in `docs/DECISIONS.md`.

| Topic | `SETR_Trng` said | Course says | Why |
|---|---|---|---|
| Functional baseline | Set at the SRR | Approved at SFR exit | Owner decision, 2026-12-28. The Workbench model and DAU agree |
| Allocated baseline | Set at the SFR | Not taught here. The PDR course sets it at the PDR | Owner decision, 2026-12-28 |
| Technology readiness | Level 4 is a hard floor | No formal minimum at the SRR. Level 6 is recommended by Milestone B | The DoD guidebook (October 2026) names no level for the SRR, and the owner knows of none (2026-12-28) |
| Interface control document | Draft at the SRR | First draft at the SFR | Workbench |
| Concept of operations | Signed before the review | Agreed before the review | Who signs depends on the program |
| Cost of late changes | "10 to 100 times" | What has to be redone at each stage, with no multiplier | No source was given for the number |

## DID numbers, checked in ASSIST (2026-12-28)

| Document | `SETR_Trng` said | Found |
|---|---|---|
| System specification | DI-TMSS-81816 (a COTS manual) and DI-SESS-81784 (not in ASSIST) | DI-IPSC-81431 |
| Concept of operations | DI-IPSC-81430 in one place, DI-SESS-81782 (not in ASSIST) in another | DI-IPSC-81430 |
| Systems engineering plan | DI-MGMT-81024 (cancelled, and it was the SEMP) | No DID. The government writes it. The contractor's SEMP is DI-SESS-81785 |
| Traceability matrix | DI-SESS-81757 (this is the design review package) | No standard DID |
| Technology readiness assessment | DI-MISC-81655 and DI-MISC-81671 (neither in ASSIST) | None found |
| Interface control document | DI-CMAN-80639 (not in ASSIST) | DI-SESS-81248 |
| Progress report | DI-MGMT-80227 (cancelled) | Left out of the course |
| Master schedule | DI-MGMT-81650 (cancelled) | DI-MGMT-81861 |

## Still to check

1. The DoD guidebook asks for outside connections in interface control documents at the SRR. The course follows the Workbench: first draft at the SFR. It is a question in the review panel.
2. The alternatives lists for requirements, concepts and technology readiness were written from general knowledge. Only the two DoD guidebooks were opened.
3. **TRM references** name the SRR part of Appendix B. Nobody opened the TRM during this work.
