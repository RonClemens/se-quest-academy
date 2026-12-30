# PDR course migration

Source: `SETR_Trng/PDR` (14 lessons, 2 appendices, quiz), with topics compared against the PDR entry in `SoYouWantSETRs` and document timing taken from the SE Workbench.
Status: **not yet reviewed by a subject-matter expert.** An AI session wrote it. `meta.reviewed` is empty on every document.

## What came across

| Source | Here |
|---|---|
| Lessons 1 to 10, 13, 14 | `pdr-intro` to `pdr-failure-analysis`, `pdr-exit`, `pdr-summary` |
| Appendix A.1 (engineering changes), A.2 (budgets) | `pdr-changes`, `pdr-budgets`, now in the main sequence |
| Lesson 11, failure modes KO-1 to KO-10 | Ten `ko-pdr-*` boss exercises |
| Lesson 12, six design statements rated on four questions | `rate-a-design-statement` |
| Entry and exit criteria | `reference/setr/setr-pdr.json` and two lessons |
| None (shared lifecycle series) | `pdr-every-role`, **generated** by `tools/role-lessons.mjs`. Do not edit it by hand |
| None | **New:** 41 knowledge check questions, 3 quests, the track tiers and the capstone |

The rules are the same as for the SSR course: own wording, references only, no program detail, the made-up **Pump Test Stand** as the example, and `guidance` alternatives where a lesson leans on a guide. The hardware items use the same names as the CDR, TRR and SVR/FCA courses: Motor Drive Cabinet, Pump Fixture, Sensor Unit and Overspeed Trip. All weights, percentages and shares in the lessons are invented for the example.

## Owner decisions applied

- The SRS is **final at the PDR**. The source wanted it approved before the PDR starts. The course says "reviewed at the SSR and ready to become final".
- The configuration management plan is approved before the first review, and the development plan by SSR exit, so the PDR entry list assumes both. **Changed 2026-12-30:** it is due early, and no one review owns it (decision 4).

## Where the source and the course differ

| Topic | `SETR_Trng` said | Course says | Why |
|---|---|---|---|
| Functional baseline | Set at the SRR in one place, by PDR entry in another | Approved at SFR exit | Owner decision, 2026-12-28. The Workbench and DAU agree. The PKM mapping is still an open question |
| Allocated baseline contents | Led by design descriptions (SSDD, IDD) | Led by each item's requirements and interfaces, with design descriptions as support | DAU description of the allocated baseline |
| Interface design description | New at the PDR | Final at the PDR | Workbench |
| Interface control document | Baselined at the PDR | Approved at the PDR, full details by the CDR | Owner decision, 2026-12-29 |
| Failure analysis and reliability predictions | Part of the PDR package | Draft at the PDR, final at the CDR | Workbench |
| Open critical findings at exit | Closed | Resolved before closing, with a note that the DoD guidebook wants all action items closed | See `docs/DECISIONS.md` |

## DID numbers, checked on the web (2026-12-25)

Titles were checked in public index listings, not the official DoD ASSIST database. The course leaves off revision letters. Check ASSIST before using one in a contract.

| Document | `SETR_Trng` said | Found |
|---|---|---|
| System/subsystem design description | DI-SESS-81758 (this is Logistics Product Data) | DI-IPSC-81432 |
| Interface design description | DI-SESS-81759 | DI-IPSC-81436 |
| Software design description | DI-IPSC-81435 | Same |
| Interface control document | DI-CMAN-80639 | DI-SESS-81248 (revision B, 2015), which replaced DI-CMAN-81248A |
| Failure analysis | DI-SESS-81632 (this is Interface Specification) | DI-SESS-81495 |
| Reliability predictions | DI-RELI-80239 | DI-SESS-81497 |

The Workbench lists the interface control document as `DI-CMAN-81248 [VERIFY]`. That looks out of date. It was not changed here.

`DI-IPSC-82259` for the hardware item specification comes from the Workbench, where the owner confirmed it. It was not checked again. What the source's DI-SESS-81759, DI-CMAN-80639 and DI-RELI-80239 cover was not checked either.

## Still to check

1. **Technology readiness.** The lesson says many programs want level 6 by the PDR, or a strong plan. The source used level 5 as its floor. **Checked 2026-12-28:** the DoD guidebook supports level 6. See `docs/DECISIONS.md`.
2. **Class I and Class II.** The lesson gives a short version of the tests. The contract and its configuration management standard have the full list.
3. **The alternatives lists** were written from general knowledge, not checked against each document. That includes the note that MIL-STD-1629A is cancelled.
4. **TRM references** name the PDR part of Appendix B. Nobody opened the TRM during this work.
5. **Left out because it was not checked:** the source's processing times for changes and its margin policy.
6. **Documents left out:** systems engineering plan, master schedule and technology readiness assessment deliverables.
