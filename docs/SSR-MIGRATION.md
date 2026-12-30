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

## Decided by the owner (2026-12-25)

1. The software development plan must be **approved to exit** the SSR. At entry it may still be out for approval. This departs from `SETR_Trng`, which required it at entry. **Changed 2026-12-28:** the configuration management plan is baselined heading into the **first** SETR event, so it is already approved at the SSR. **Changed 2026-12-30:** it is due early, and no one review owns it (decision 4).
2. The SRS is **final at the PDR**.
3. DO-178C and MIL-STD-882E are taught as separate methods.
4. Lessons show the **alternative guidance documents**. The contract's Performance Work Statement decides which applies. See the `guidance` field on lessons.

## DID numbers, checked on the web (2026-12-25)

Checked against public index sites, not the official DoD ASSIST database. The course leaves off revision letters. Check ASSIST before using one in a contract.

| Document | `SETR_Trng` said | Found | Latest revision found |
|---|---|---|---|
| Software test plan | DI-IPSC-81440 (this is the test **report**) | DI-IPSC-81438 | A (1999) |
| Software development plan | DI-MCCR-80030 | DI-IPSC-81427 | B (2017) |
| Configuration management plan | DI-MCCR-80025 | DI-SESS-80858, which replaced DI-CMAN-80858B | D (2020, from one retailer listing) |

## Still to check

1. **Software test plan timing.** The source has an outline at the SSR. The Workbench has the first draft at the PDR. The course says outline at the SSR, draft at the PDR. See `docs/DECISIONS.md`, row 7.
2. **The alternatives list.** The guides and the "when it often applies" notes were written from general knowledge, not checked against each document.
3. **Left out because it was not checked:** the source's DO-178C objective count and effort multiplier, and its mapping of software to TRL 6 and 7.
4. **Documents left out.** The source's TRA, SEMS and IMS entries are not in the document lesson.
