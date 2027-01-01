# SE Quest Academy

A quest-based systems engineering training program. DRAFT: the engine is in place, with courses for every review from the Alternative Systems Review (ASR) to the In-Service Review (ISR), and courses on the whole life cycle, working as one team, the contract documents, risk and choices, planning and measuring, trying it with users, handing it over and retiring it, and how much of this a small job needs. The review courses are the ASR, the System Requirements Review (SRR), the System Functional Review (SFR), the Software Specification Review (SSR), the Preliminary Design Review (PDR), the Critical Design Review (CDR), the System Integration Review (SIR), the Test Readiness Review (TRR), the System Verification Review with the Functional Configuration Audit (SVR/FCA), the Production Readiness Review (PRR), the Physical Configuration Audit (PCA) and the In-Service Review (ISR). **The courses have not been reviewed by a subject-matter expert yet.** See `docs/SRR-MIGRATION.md`, `docs/SFR-MIGRATION.md`, `docs/SSR-MIGRATION.md`, `docs/PDR-MIGRATION.md`, `docs/CDR-TRR-SVR-MIGRATION.md`, `docs/PRR-PCA-ISR-COURSES.md` and `docs/IPPD-MIGRATION.md`.

## What this is

- **Engine**: a small static web app with levels, XP, starter quests, role tracks, badges, daily challenges, and progress that survives in a browser or in an LMS. The design follows the `ipb_viz` Quest mode and Training center.
- **Curriculum**: SETR and program-process lessons, exercises and tracks, migrated from `SETR_Trng`, `SoYouWantSETRs` and the durable parts of `IPPDTraining`.
- **Lifecycle series**: the nine-gate, ten-role model shared with the SE Workbench, `ipb_viz` and `SETR_Trng`, vendored under `data-schema/vendored/se-workbench/` and mapped onto PKM ids in `data-schema/crosswalk/`. The "Every role at ..." lessons are generated from it.
- **Arena**: the SE Workbench (`MK--710-SSR-SysEng-Story`) is where learners practise on demo data. This repo links to it and does not copy it.

## Layers

| Layer | Folder | Public? |
|---|---|---|
| Methodology and curriculum (PKM-safe) | `content/`, `reference/`, `methodology/` | Yes |
| Shape definitions | `schema/`, `data-schema/` | Yes |
| Synthetic demo data | `mock-data/` | Yes |
| Program-specific facts (PDKM overlay) | `overlay/` (git-ignored) | **No, never committed** |

Layout: `engine/` (pure logic, no DOM), `app/` (the page), `tools/` (build, validate, boundary check, SCORM and H5P packagers), `tests/`.

See `docs/DECISIONS.md` for the reference behind each course decision. See `docs/ARCHITECTURE.md`, and `docs/PKM-PDKM-FINDINGS.md` for what the Workbench read turned up.

## Build, test, package

```
npm install
npm run check                                   # validate content, unit tests, boundary check
npm run build                                   # writes dist/ (static files)
NODE_PATH=/opt/node22/lib/node_modules node tests/browser-smoke.mjs   # headless Chromium, needs dist/
node tools/package-scorm.mjs --version 1.2      # or 2004; writes packages/*.zip
node tools/package-scorm.mjs --version 1.2 --track preliminary-design   # one package per course
node tools/package-h5p.mjs                      # H5P: packages/se-quest-academy-h5p.zip, one .h5p per course and per lesson
node tools/package-h5p.mjs --track preliminary-design   # one .h5p for one course
node tools/build.mjs --site                     # the public website: the app with a draft note
node tools/build.mjs --review                  # writes dist-review/: the app plus the Guide / Test panel
node tools/review-shots.mjs                      # its feature screenshots, taken from the real app
node tools/install-hooks.sh                     # pre-push: check
```

The page works from any static file server. Open `dist/index.html` through a server, not `file://`, because the module scripts need one. Both SCORM packages were tried in a local Moodle 4.5 (launch, resume, completion). They have **not** been tried on the target Moodle.

The H5P files are not the quest app. Each one is an H5P Column of the lessons' text and knowledge checks, each boss as two questions (what is wrong, how to fix it), and the capstone brief, and the platform scores the questions. Rate-it exercises appear as worked examples and are not scored. XP, the board, saved progress and the Workbench check stay in the app and its SCORM package. The files hold content only: the platform supplies the H5P libraries (H5P.Column 1.22, H5P.AdvancedText 1.1, H5P.MultiChoice 1.16), as Moodle does from the H5P hub. The H5P files have **not** been tried in Moodle or any other H5P platform yet.

Use `--track` to give each course its own LMS activity. The LMS then receives the status "completed" when that track is done. Without `--track`, one package holds everything and completes only when **every** track is done. Each package keeps its own progress.

## The public site

Every push to `main` publishes the app to GitHub Pages (`.github/workflows/pages.yml`), after the same checks as CI. It is static files only, so it needs no server. Progress stays in each visitor's browser. The build refuses an overlay, because overlays hold program data. In the repo settings, Pages must have **GitHub Actions** as its source.

## Check the content

```
npm install
npm run validate
```

The validator checks every document against `schema/content.schema.json`, then checks ids, `buildsOn` references (no unknown ids, no cycles), track and quest references, and that nothing marked `overlay-only` sits outside `mock-data/`.
