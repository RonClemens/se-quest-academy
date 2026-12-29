# SFR course migration

Source: `SETR_Trng/SFR` (14 lessons, 2 appendices, quiz). Document timing comes from the SE Workbench and the course decisions in the catalog.
Status: **not yet reviewed by a subject-matter expert.** An AI session wrote it. `meta.reviewed` is empty on every document.

## What came across

| Source | Here |
|---|---|
| Lessons 1 to 10, 13, 14 | `sfr-intro` to `sfr-baseline`, `sfr-exit`, `sfr-summary` |
| Appendix A.1 (functional and physical decomposition) | `sfr-break-it-down` and `sfr-group-requirements` |
| Appendix A.2 (SFR and PDR compared) | `sfr-to-pdr` |
| Lesson 11, failure modes KO-1 to KO-10 | Ten `ko-sfr-*` boss exercises |
| Lesson 12, six requirements rated on four questions | `rate-a-group-requirement` |
| Entry and exit criteria | `reference/setr/setr-sfr.json` and two lessons |
| None (shared lifecycle series) | `sfr-every-role`, **generated** by `tools/role-lessons.mjs`. Do not edit it by hand |
| None | **New, 2026-12-29:** `sfr-which-icds`, `sfr-icd-examples` and the judge's table `rate-a-connection`. They look ahead to the items chosen by the PDR |
| None | **New:** `sfr-plan-the-proof`, 48 knowledge check questions, 3 quests, 5 idea cards, the track tiers and the capstone |

The rules are the same as for the other courses: own wording, references only, no program detail, and the made-up **Pump Test Stand**. At the SFR its jobs are shared among seven groups: Pump Mount, Drive, Measurement, Test Control, Fault Finding, Safety Stop and Records. They are homes for functions. The hardware and software items named in the SSR and PDR courses come later. All numbers are invented.

## Where the source and the course differ

References with pages are in `docs/DECISIONS.md`.

| Topic | `SETR_Trng` said | Course says | Why |
|---|---|---|---|
| Functional baseline | Set at the SRR | Approved at SFR exit | Owner decision, 2026-12-28 |
| System specification | Under government control since the SRR | Approved at SRR exit, formal control from SFR exit | Owner decision, 2026-12-28 |
| Interface requirements | Draft | Approved by SFR exit | Workbench |
| Design descriptions (SSDD, IDD) | Must not exist yet | First drafts may exist, for information. The board does not judge them | Workbench |
| Technology readiness | Level 4 or higher | No level named | Same rule as the SRR. The DoD guidebook names none at the SFR |
| Time needed | 3 to 6 months after the SRR, and a warning under 90 days | Event-driven, no time given | Owner decision |
| Unowned requirements | Delay the review above 5 to 10 percent | Every requirement needs an owner or a finding | No source was given for the number |
| Finding classes | Category I and II | Critical, major and minor, as in the other courses | One scheme for all courses |

## DID numbers

| Document | `SETR_Trng` said | Course uses |
|---|---|---|
| Interface requirements | DI-IPSC-81432 (this is the system design description) | DI-IPSC-81434 |
| Interface control document | DI-CMAN-80639 (not in ASSIST) | DI-SESS-81248 |
| Systems engineering plan | DI-MGMT-81024 (cancelled, and it was the SEMP) | No DID. The contractor's SEMP is DI-SESS-81785 |
| "Systems engineering master schedule" | DI-SESS-81785 (this is the SEMP) | Left out |
| Master schedule | DI-MGMT-81650 (cancelled) | DI-MGMT-81861 |
| Technology readiness assessment | DI-MISC-81655 (not in ASSIST) | Left out |

Checked in ASSIST on 2026-12-28. See `docs/SRR-MIGRATION.md` and `docs/CDRL-DID.md`.

## Still to check

1. **TRM references** name the SFR part of Appendix B. Nobody opened the TRM during this work.
2. The alternatives list for function pictures was written from general knowledge. The NASA handbook was not opened.
3. The model gave safety nothing to make at the SFR. **Changed 2026-12-29:** the reliability allocation draft is now due there (`docs/DECISIONS.md`, 8k).
