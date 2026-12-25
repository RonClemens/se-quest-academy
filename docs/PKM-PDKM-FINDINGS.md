# What the Workbench read found (PKM / PDKM)

Read: `MK--710-SSR-SysEng-Story` `client/src/types/index.ts`, `data-schema/`, `methodology/`, `mock-data/seed.json`, `vendor/architecture-guidance-v1.8.0.md`; `IPPDTraining/data-schema/functional-areas.json`.

## What exists

- The **PKM entity model itself is not in the Workbench repo.** It lives upstream in `RonClemens/udm-exchange`. The Workbench holds its implementation (`types/index.ts`) and cites PKM versions in comments.
- The Workbench's "PDKM" is **synthetic**. Fields that a real PDKM would replace are marked `// @domain-placeholder`, listed in `data-schema/DOMAIN_PLACEHOLDER_FIELDS.md`, and shown on its PDKM Promises tab. Real program data lives only in CUI repos.
- Entities (22 collections in `seed.json`): Program, Project, Baseline, Milestone, LogicalSubsystem, ConfigurationItem, Requirement, VerificationEvent, ChecklistItem, Gap, RiskItem, InterfaceRecord, Specification, SafetyDeliverable, ProgramPlanningDeliverable, Role, FunctionalArea, RequirementTypeRaci, Recommendation, CotsRecord, plus delta matrix and A/B compatibility rows.
- `methodology/guidance/` has 14 modules (SETR, DID, safety, INCOSE, DBx/MBx, TDP, AAF phases, etc.) and prompts. `seed.json` and two `mock-data/starter-packs/` are usable as demo data.

## Confirmed against the upstream PKM (udm-exchange, PKM Entity Model v0.24.0, draft, 2026-09-15)

- `udm-exchange` is public. The canonical model is `pkm/PKM_ENTITY_MODEL.md`. Seed taxonomies are `pkm/data/functional-areas.json` (7 areas) and `pkm/data/roles.json` (7 default roles, e.g. `role-lse`, `role-sw`).
- **28 entities.** PKM names differ from Workbench names: `CI` (Workbench `ConfigurationItem`), `Interface` (`InterfaceRecord`), `Deliverable` (`SafetyDeliverable`, `ProgramPlanningDeliverable`). `Specification`, `CotsRecord`, `Recommendation` and `AbCompatibilityRow` are Workbench-only. The schema's `pkmEntity` list now uses the PKM names, with an optional `appType` for app-specific types.
- **PKM has no training or curriculum entity**, and says so for content in general: no entity holds content, only structure and references. Training content therefore does not belong in the PKM. It references PKM entities by name, which is what the schema does.
- **PKM does not fix the SETR event list.** `Milestone` says "SRR, SFR, PDR, CDR, TRR, etc." and `milestoneType` is `SETR` or `AcquisitionGate`. The ten-event sequence in SoYouWantSETRs and the 8 in the Workbench are each app-level choices.
- PKM's own rule on stable ids and a `meta` block on every export is what `data-schema/PKM_VERSIONS.json` here follows.

## Issues to resolve

1. **Version drift (confirmed).** The Workbench `PKM_VERSIONS.json` says PKM 0.14.0. Upstream is 0.24.0 and the Workbench's own types cite it. It needs updating there. This repo now records 0.24.0.
2. **FunctionalArea count (resolved).** Upstream has 7 areas, adding `systems-engineering` (v0.18.0) and `technical-authority` (v0.19.0). IPPDTraining's vendored copy (5 areas, v0.15.0) is stale.
3. **Methodology is not yet program-neutral.** `methodology/README.md` says several guidance files still carry Baseline-A/B-specific narrative (notably `recoveryProgramGuidance.ts`, parts of `dbxMbxGuidance.ts` and `setrGuidance.ts`). Do not copy them into a public repo until the Guidance section 7 step 5 split is done.
4. **The SETR event list differed by repo.** Now pinned in PKM v0.25.0 (`pkm/data/setr-events.json`, on branch `claude/amazing-wright-055fbd` of udm-exchange, not yet merged to main), with four disagreements left open as PKM section 5 item 17.
   Original finding: Workbench: 8 (SRR, SFR, SSR, PDR, CDR, TRR, SVR, PRR). SoYouWantSETRs: 10 (adds SIR and PCA, FCA/SVR before PCA). SETR_Trng's landing page includes ASR and PCA. CDRL Path brief: ASR through ISR. SSR is "Software Specification Review" in all of them. Someone has to choose: add a canonical list to PKM reference data, or keep it in this repo's `reference/setr/`.
5. **Verbatim government text.** SoYouWantSETRs `app.js` carries verbatim NAVSEA TRM v3.0 criteria and DRIP (DI-SESS-81757A) content. Its source files are git-ignored there. Confirm distribution before copying it into a public repo. `udm-exchange` itself keeps reference PDFs (MIL-STDs, INCOSE handbook), so there is precedent, but a person should still decide.
6. **Overlap to retire:** SETR criteria and baselines in SoYouWantSETRs and Workbench `setrGuidance.ts`; program tracking in SoYouWantSETRs and the Workbench.
7. **Roster-style content is PDKM-adjacent.** PKM keeps `Role` as a position and personnel records out of scope. That matches the decision to keep named rosters in IPPDTraining out of the public curriculum.

## What I did not read

- Real PDKM data (CUI side).
- The `proposals/`, `feedback/` and `migration-plans/` folders in `udm-exchange`, beyond file names. `pkm/examples/pdkm-pseudodata-v0.3.0.json` is a working example of a PDKM export and is worth checking the overlay design against.
- Workbench `client/src/api/starterPacks.ts` and the export/import format, which an arena `verify` would depend on.
