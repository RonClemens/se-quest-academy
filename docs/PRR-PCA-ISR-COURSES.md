# PRR, PCA and ISR courses

`SETR_Trng` has no course for these three reviews, so these are **new**. They were written from public DoD guidebooks and the SE Workbench model. `SoYouWantSETRs` has PRR and PCA pages, used only to compare topics.
Status: **not yet reviewed by a subject-matter expert.** An AI session wrote them. `meta.reviewed` is empty on every document.

## What is here

| | PRR | PCA | ISR |
|---|---|---|---|
| Question | Can we build it again and again? | Does the unit match its papers? | Is it working in real use? |
| Lessons | 13 (one generated) | 11 | 10 |
| Bosses | 8 | 8 | 6 |
| Judge's table | Build steps | Audit findings | Field reports |
| Quest | Walk the shop floor | Spot the difference | Find the real cause |

They share one track, `production-and-service`, with one final challenge. There are 102 knowledge check questions and 15 idea cards.
`prr-every-role` is **generated** by `tools/role-lessons.mjs` and covers the PRR and the PCA together, because the lifecycle series holds them as one stop. The ISR has no role table: the Workbench model gives it no contract documents on purpose.

The rules are the same as for the other courses: own wording, references only, no program detail, and the made-up **Pump Test Stand**. Here 12 repair shops order one each. Three are built first, then nine. All numbers are invented.

## Choices to check

References with pages are in `docs/DECISIONS.md`, rows 26 to 35.

1. **Order.** The course teaches SVR/FCA, PRR, PCA, ISR. `SoYouWantSETRs` puts the PCA before the SVR/FCA, with the PRR last. The DoD guidebook goes from the PRR to the PCA.
2. **The PCA is held after the small batch and before the main batch.** The guidebook says it usually comes after operational testing and before the full-rate decision. The course leaves operational testing out of the story to keep it simple.
3. **The ISR has thin support.** No DoD guidebook opened for this work has a section on an In-Service Review. The course teaches the engineering work the guidebooks do ask for during use, and the lesson says so. The Navy manual lists the event: we know this only from the product table copied into `SoYouWantSETRs`, not from the manual itself.
4. **Sustainment reviews in law** (10 U.S.C. 4323) are not in the course. The text could not be opened from here. Search summaries say large defense programs need one every five years. It may be worth adding once someone has read it.
5. The alternatives lists (AS9102, EIA-649, SD-22, the readiness level deskbook, ISO/IEC/IEEE 24748-8) name documents that were not opened.
