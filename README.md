# SE Quest Academy

A quest-based systems engineering training program. DRAFT: the engine and one full course, the Software Specification Review (SSR), are in place. **The course has not been reviewed by a subject-matter expert yet.** See `docs/SSR-MIGRATION.md`.

## What this is

- **Engine**: a small static web app with levels, XP, starter quests, role tracks, badges, daily challenges, and progress that survives in a browser or in an LMS. The design follows the `ipb_viz` Quest mode and Training center.
- **Curriculum**: SETR and program-process lessons, exercises and tracks, migrated from `SETR_Trng`, `SoYouWantSETRs` and the durable parts of `IPPDTraining`.
- **Arena**: the SE Workbench (`MK--710-SSR-SysEng-Story`) is where learners practise on demo data. This repo links to it and does not copy it.

## Layers

| Layer | Folder | Public? |
|---|---|---|
| Methodology and curriculum (PKM-safe) | `content/`, `reference/`, `methodology/` | Yes |
| Shape definitions | `schema/`, `data-schema/` | Yes |
| Synthetic demo data | `mock-data/` | Yes |
| Program-specific facts (PDKM overlay) | `overlay/` (git-ignored) | **No, never committed** |

Layout: `engine/` (pure logic, no DOM), `app/` (the page), `tools/` (build, validate, boundary check, SCORM packager), `tests/`.

See `docs/ARCHITECTURE.md`, and `docs/PKM-PDKM-FINDINGS.md` for what the Workbench read turned up.

## Build, test, package

```
npm install
npm run check                                   # validate content, unit tests, boundary check
npm run build                                   # writes dist/ (static files)
NODE_PATH=/opt/node22/lib/node_modules node tests/browser-smoke.mjs   # headless Chromium, needs dist/
node tools/package-scorm.mjs --version 1.2      # or 2004; writes packages/*.zip
node tools/install-hooks.sh                     # pre-push: check
```

The page works from any static file server. Open `dist/index.html` through a server, not `file://`, because the module scripts need one. Both SCORM packages were tried in a local Moodle 4.5 (launch, resume, completion). They have **not** been tried on the target Moodle.

## Check the content

```
npm install
npm run validate
```

The validator checks every document against `schema/content.schema.json`, then checks ids, `buildsOn` references (no unknown ids, no cycles), track and quest references, and that nothing marked `overlay-only` sits outside `mock-data/`.
