# SE Quest Academy

A quest-based systems engineering training program. DRAFT: this is the phase 1 skeleton, schema and one synthetic example per content type. It contains no real curriculum yet.

## What this is

- **Engine** (to build): a small static web app with levels, XP, starter quests, role tracks, badges, daily challenges, and progress that survives in a browser or in an LMS. The design follows the `ipb_viz` Quest mode and Training center.
- **Curriculum**: SETR and program-process lessons, exercises and tracks, migrated from `SETR_Trng`, `SoYouWantSETRs` and the durable parts of `IPPDTraining`.
- **Arena**: the SE Workbench (`MK--710-SSR-SysEng-Story`) is where learners practise on demo data. This repo links to it and does not copy it.

## Layers

| Layer | Folder | Public? |
|---|---|---|
| Methodology and curriculum (PKM-safe) | `content/`, `reference/`, `methodology/` | Yes |
| Shape definitions | `schema/`, `data-schema/` | Yes |
| Synthetic demo data | `mock-data/` | Yes |
| Program-specific facts (PDKM overlay) | `overlay/` (git-ignored) | **No, never committed** |

See `docs/ARCHITECTURE.md`, and `docs/PKM-PDKM-FINDINGS.md` for what the Workbench read turned up.

## Check the content

```
npm install
npm run validate
```

The validator checks every document against `schema/content.schema.json`, then checks ids, `buildsOn` references (no unknown ids, no cycles), track and quest references, and that nothing marked `overlay-only` sits outside `mock-data/`.
