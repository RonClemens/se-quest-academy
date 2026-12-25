# What the Workbench read found (PKM / PDKM)

Read: `MK--710-SSR-SysEng-Story` `client/src/types/index.ts`, `data-schema/`, `methodology/`, `mock-data/seed.json`, `vendor/architecture-guidance-v1.8.0.md`; `IPPDTraining/data-schema/functional-areas.json`.

## What exists

- The **PKM entity model itself is not in the Workbench repo.** It lives upstream in `RonClemens/udm-exchange`. The Workbench holds its implementation (`types/index.ts`) and cites PKM versions in comments.
- The Workbench's "PDKM" is **synthetic**. Fields that a real PDKM would replace are marked `// @domain-placeholder`, listed in `data-schema/DOMAIN_PLACEHOLDER_FIELDS.md`, and shown on its PDKM Promises tab. Real program data lives only in CUI repos.
- Entities (22 collections in `seed.json`): Program, Project, Baseline, Milestone, LogicalSubsystem, ConfigurationItem, Requirement, VerificationEvent, ChecklistItem, Gap, RiskItem, InterfaceRecord, Specification, SafetyDeliverable, ProgramPlanningDeliverable, Role, FunctionalArea, RequirementTypeRaci, Recommendation, CotsRecord, plus delta matrix and A/B compatibility rows.
- `methodology/guidance/` has 14 modules (SETR, DID, safety, INCOSE, DBx/MBx, TDP, AAF phases, etc.) and prompts. `seed.json` and two `mock-data/starter-packs/` are usable as demo data.

## Issues to resolve

1. **Version drift.** `data-schema/PKM_VERSIONS.json` says PKM `0.14.0`, but `types/index.ts` cites PKM Entity Model `v0.24.0` (Steps 16 and 17). That is the failure Guidance section 8.1 warns about. `data-schema/PKM_VERSIONS.json` here is left as TODO until confirmed.
2. **FunctionalArea count.** The vendored copy in IPPDTraining has 5 default areas (PKM 0.15.0). The Workbench comment says 7 and `seed.json` has 7.
3. **Methodology is not yet program-neutral.** `methodology/README.md` says several guidance files still carry Baseline-A/B-specific narrative (notably `recoveryProgramGuidance.ts`, parts of `dbxMbxGuidance.ts` and `setrGuidance.ts`). Do not copy them into a public repo until the Guidance section 7 step 5 split is done.
4. **The SETR event list differs by repo.** Workbench: 8 (SRR, SFR, SSR, PDR, CDR, TRR, SVR, PRR). SoYouWantSETRs: 10 (adds SIR and PCA, FCA/SVR before PCA). SETR_Trng's landing page includes ASR and PCA. CDRL Path brief: ASR through ISR. One canonical list should live in the PKM. SSR is "Software Specification Review" in all of them.
5. **Verbatim government text.** SoYouWantSETRs `app.js` carries verbatim NAVSEA TRM v3.0 criteria and DRIP (DI-SESS-81757A) content. Its source files are git-ignored there. Confirm distribution before copying it into a public repo.
6. **Overlap to retire:** SETR criteria and baselines in SoYouWantSETRs and Workbench `setrGuidance.ts`; program tracking in SoYouWantSETRs and the Workbench.

## What I did not read

- The upstream PKM entity model in `udm-exchange` (not attached to this session). It should be read before schema 0.2.0.
- Real PDKM data (CUI side).
- Workbench `client/src/api/starterPacks.ts` and the export/import format, which an arena `verify` would depend on.
