# CDR, TRR and SVR/FCA course migration

Source: `SETR_Trng/CDR`, `SETR_Trng/TRR` and `SETR_Trng/SVR` (16 sections each), written in the same session as this migration.
Status: **not yet reviewed by a subject-matter expert.** An AI session wrote both the source modules and this course. `meta.reviewed` is empty on every document.

## What came across

| Source (each module) | Here |
|---|---|
| Lessons 1 to 10, 13, 14 | 11 lessons per review (`cdr-*`, `trr-*`, `svr-*`); some source lessons are merged |
| Lesson 11, failure modes KO-1 to KO-10 | Ten `ko-*` bosses per review (30 in all) |
| Lesson 12, six items rated on four criteria | `rate-a-build-to-statement`, `rate-a-procedure-step`, `rate-a-verification-closure`, **five** items each |
| Appendix A.1, every role | `cdr-every-role`, `trr-every-role`, `svr-every-role` (and a new `ssr-every-role`), **generated** by `tools/role-lessons.mjs` from the vendored lifecycle series |
| Appendix A.2, checklists | Folded into the entry and exit lessons and `reference/setr/setr-{cdr,trr,svr}.json` |
| None | **New:** 111 knowledge-check questions (12 of them in the generated role lessons), 3 quests (`freeze-the-design`, `go-or-no-go`, `open-the-evidence`), 6 concepts, the `design-to-evidence` track and its capstone |

## Rules followed

- The fictional **Pump Test Stand** from the SSR course carries on. At the CDR its hardware is added: Motor Drive Cabinet, Pump Fixture, Sensor Unit, Overspeed Trip and the harness. The Overspeed Trip plays the role the source's safety hardware played.
- No program names, requirement ids, document numbers or values from the source. The boundary check (B8) passes.
- Document stages (final, draft, update) come from the SE Workbench CDRL path model, the same source the other apps use. Lessons name documents, not DID numbers.
- Lessons that lean on a guidance document list alternatives in `guidance`: reviews, technical data packages, failure modes analysis, measurement uncertainty and calibration, failure reporting, and configuration audits.
- Sources are cited with `quote: false`. Nobody opened the TRM or the standards to check them during this work.

## Please check these

Items 1, 2 and 4 were checked against public sources on 2026-12-28. See `docs/DECISIONS.md`.

1. **Hard stops.** CDR: PDR findings closed, detailed design complete, interfaces final. TRR and SVR: the course gives severities, not hard stops.
2. **The 4 to 1 accuracy ratio** is taught as "a common rule", with guard bands as the fallback. Your program's test plan may set a different rule.
3. **Finding severities** and when each must close (CDR, TRR, SVR) are this course's own scheme, as in the source modules.
4. **Settled 2026-12-28:** the SVR and the FCA are one review with two names. **Sampling rule for opening records:** all safety-related rows, all rows with a changed method or failure history, and a random sample of the rest. This is a suggested practice, not a cited one.
5. **Software version description** first drafted at the TRR (Workbench model) and final at the PRR. The source SETR_Trng modules agree.
6. **The traceability matrix has no maturity stages** in the Workbench model (it is program-tailored). The SVR course treats it as closed at the SVR.

## Cross-references and gaps found

- **Gate and event ids differ.** The series has `SVR_FCA` and `PRR_PCA`; PKM has `setr-svr` (FCA as an alias), `setr-prr` and a separate, non-default `setr-pca`, plus `setr-asr` and `setr-sir`, which the series has no gate for. Mapped in `data-schema/crosswalk/lifecycle-series.json`.
- **Role gaps.** PKM's seven default roles have nothing for test and evaluation or sustainment, and only nearest matches for mechanical, electrical and harness (IPT lead) and quality (CM lead). Candidates to raise in `udm-exchange`.
- **Sustainment has no documents at the TRR or the SVR** in the Workbench model. The courses teach the service check instead (field test equipment at the TRR, maintainability shown at the SVR). A candidate to raise in the Workbench. **Changed 2026-12-29:** draft technical manuals are now due at the TRR (`docs/DECISIONS.md`, 8k).
- **PKM version.** `data-schema/PKM_VERSIONS.json` says PKM 0.24.0, while the vendored SETR list and the content say 0.25.0. Left as it is for the owner to settle.
- **SETR_Trng fixed.** The SSR module there gave the software test plan the test report's DID; it now uses the Workbench's numbers (thanks to item 1 of `docs/SSR-MIGRATION.md`).
