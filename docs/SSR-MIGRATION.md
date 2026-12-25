# SSR course migration

Source: `SETR_Trng/SSR` (16 lessons), with topics compared against the SSR entry in `SoYouWantSETRs`.
Status: **not yet reviewed by a subject-matter expert.** An AI session wrote it. `meta.reviewed` is empty on every document.

## What came across

| Source | Here |
|---|---|
| Lessons 1 to 10, 13, 14 | Lessons `ssr-intro` to `ssr-reused-software`, `ssr-exit`, `ssr-summary` |
| Appendix A.1 (safety), A.2 (security) | `ssr-safety-levels`, `ssr-security-requirements`, now in the main sequence |
| Lesson 11, failure modes KO-1 to KO-10 | Ten `ko-*` boss exercises |
| Lesson 12, six requirements rated on four questions | `rate-a-software-requirement` |
| Entry and exit criteria | `reference/setr/setr-ssr.json` and two lessons |
| None | **New:** 41 knowledge check questions, 3 quests, the track tiers and the capstone |

## Rules followed

- TRM, DRIP and DID material is cited under `meta.sources` with `quote: false`. The wording is our own.
- Program-specific detail was left out: system and software names, requirement ids, values, supplier and document status. The example is a made-up **Pump Test Stand**. Boundary rule B8 blocks weapon-style names in content.
- The citations come from the source repos. Nobody opened the TRM, DRIP or DIDs to check them during this work.

## Please check these

The source repos disagree with each other, or the course departs from the source.

1. **Software test plan DID.** The source says DI-IPSC-81440. The Workbench data model has 81438 for the plan and 81440 for the test report. The course uses 81438.
2. **Software test plan timing.** The source has an outline at the SSR. The Workbench has the first draft at the PDR. The course says outline at the SSR, draft at the PDR.
3. **Development plan DID.** The source says DI-MCCR-80030. The Workbench data model does not confirm it, so the course says "Set by contract".
4. **Configuration management plan DID.** The source says DI-MCCR-80025. The Workbench has DI-CMAN-80858B. The course uses DI-CMAN-80858 with no revision letter.
5. **Is the development plan approved or drafted at SSR entry?** `SETR_Trng` says approved, and a hard stop. `SoYouWantSETRs` says drafted. The course teaches approved, and says that guides differ.
6. **When is the SRS final?** `SoYouWantSETRs` baselines it at SSR exit. The Workbench has it final at the PDR, marked as the owner's decision. The course follows the Workbench.
7. **DO-178C and MIL-STD-882E.** The source blends them: it has 882E feeding a DAL. The course keeps them apart and says to use the one the contract names. It also drops the source's objective count and effort multiplier, which were not checked.
8. **Hard stops.** The course treats three entry items as hard stops: SFR closed, development plan, configuration management plan.
9. **Technology readiness.** The source's mapping of software to TRL 6 and 7 was left out, because it was not checked.
10. **Documents left out.** The source's TRA, SEMS and IMS entries are not in the document lesson.
