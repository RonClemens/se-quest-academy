# Architecture (DRAFT 0.1)

## 1. Goals

1. One quest-based training program for SETRs, program process and SE Workbench work.
2. Learner data stays in the browser or the LMS. No outside network calls (Moodle on AppStream and CUI networks).
3. Public repo holds the engine and generic curriculum. Program-specific facts arrive from a private overlay.

## 2. Follows the Workbench architecture guidance

The SE Workbench vendors "Reusable SE Webapp Architecture Guidance" v1.8.0. This repo adopts the same split:

| Guidance | Here |
|---|---|
| `/methodology` (public-safe SE logic and prompts) | `methodology/` and `content/` |
| `/data-schema` (shape only, stable ids, explicit references) | `schema/`, `data-schema/` |
| `/mock-data` (public synthetic data) | `mock-data/` |
| Real program data injected at runtime | `overlay/` |
| `PKM_VERSIONS.json` as the one version source | `data-schema/PKM_VERSIONS.json` |

Content references PKM entities by **name only** (`pkm: [{ entity: "Milestone" }]`). It never embeds PKM or PDKM instance data.

## 3. Public / private boundary

- A content file carries `meta.classification`: `public` or `overlay-only`.
- Public text may contain tokens such as `{{pdkm:Role.LSE.name|the Lead Systems Engineer}}`. With no overlay, the fallback shows. With an overlay, the program's value shows. Public text is always readable on its own.
- An overlay is one JSON document (`kind: overlay`) plus optional overlay-only content. It is loaded at deploy time and is never committed (`.gitignore` blocks `/overlay/`, `/private/`, `*.overlay.json`).
- Verbatim text from government documents (NAVSEA TRM, DIDs) needs a distribution check by a person before it is marked public (`meta.reviewed`). An AI session does not attest this.
- `tools/boundary-check.mjs` enforces this (rules B1 to B8: private paths, binary files, classification, unreviewed verbatim text, outside URLs, the page CSP, tokens without fallback, program names). It never prints the text it matched. It runs in CI and as a pre-push hook (`tools/install-hooks.sh`).
- `app/index.html` sets `connect-src 'none'` and allows no outside host, so the page cannot send data anywhere. A loaded overlay is held in memory for that tab and is never written to storage.

## 3a. SETR list

The SETR event vocabulary (names, abbreviations, aliases, typical order, default or not) is owned by PKM: `pkm/data/setr-events.json` in `udm-exchange` (PKM v0.25.0). This repo vendors a pinned copy under `data-schema/vendored/pkm/` and the validator checks that every `setrEvents` id in content exists there. The teaching text for each event lives here, under `reference/setr/`, keyed by the PKM id.

## 3b. Lifecycle series (shared with the other training apps)

The SE Workbench owns a methodology model, the **lifecycle series** (`lifecycle-series/1`): nine gates (SRR to ISR), ten roles, and what each role makes and needs at each gate, worked out from the Workbench's CDRL path model. `ipb_viz` and `SETR_Trng` read the same model at the same commit, so every app in the series shows the same roles, documents and maturities.

- **The Workbench stays a separate repo (Ron, 2026-12-31).** It is the source, and this app keeps its own pinned copy. Nothing here replaces it, and it is not retired. The capstone's links open it. When it changes, refresh here on purpose.
- `data-schema/vendored/se-workbench/`: `series.json`, `lifecycle.mjs`, `cdrl-model.json` and `cdrl-purposes.json`, verbatim, pinned in `VENDOR.json` with sha256s. Refresh with `node tools/vendor-lifecycle.mjs <workbench checkout>`; `--check` confirms nothing changed. Never hand-edit.
- `data-schema/crosswalk/lifecycle-series.json`: series gates to PKM SETR event ids (the series holds SVR with FCA and PRR with PCA; PKM keeps PCA separate), and series roles to PKM default Role ids, marked exact, nearest or none. Gaps go upstream (`udm-exchange` for roles, the Workbench for gates), not patched here.
- `tools/role-lessons.mjs` writes the "Every role at ..." lessons from the series. Never edit them by hand; `tests/lifecycle.test.mjs` fails if they are out of date, if a vendored file changed, or if the crosswalk misses a gate, role or PKM event.

## 4. Content model

Documents (see `schema/content.schema.json`):

| Kind | Role | Pattern from |
|---|---|---|
| `concept` | One teachable idea, with where to practise it and what it builds on | ipb_viz feature catalog and `BUILDS_ON` |
| `lesson` | Steps plus a knowledge check with a reason per answer | ipb_viz Training center |
| `quest` | Starter quest: 3 short steps, says what it opens up | ipb_viz starter quests |
| `exercise` | `rate-items` (score against an expert key) or `knockout` (a failure mode as a "boss") | SETR_Trng quiz and KO-n |
| `track` | Role path in tiers to a capstone, with LMS report settings | ipb_viz tracks |
| `setr-event` | Reference data for one review | SoYouWantSETRs EVENTS |
| `overlay` | Private program facts | new |

Lesson `body` uses a small Markdown subset (`engine/markdown.js`), turned into page elements with `textContent`, so content cannot add HTML. Practice tasks name a Workbench tab from `data-schema/workbench-tabs.json`, and the validator rejects any other.

**The game board** (`engine/board.js` for the rules, `app/game-ui.js` for the screens, `app/art.js` for the pictures), modelled on the ipb_viz world map, quest tracker and starter quests:

- The map has eight course boards that belong to no single review (Base camp, Size, Team, Papers, Risk, Plan, Hands and Project, `COURSES`), and every PKM review in order. Base camp holds the "Start here" course, the starter quests, and the idea cards. The idea cards are extra: they do not count toward clearing the board. A review with no content yet is in the clouds.
- A review's board is built from the tracks: each tier is a stage, each step a space. Nothing about boards is written by hand, so new content appears on its own. A test checks that every item is on exactly one board.
- The die moves the piece over open spaces of the current stage only, so a roll never skips ahead. Any space can also be tapped.
- A boss battle has two rounds: what is wrong, then how to fix it. The wrong cards are the names and fixes of two other bosses of the same review (`decoys`). They are chosen by hand, because neither may also fit the story. Each wrong card takes a quarter off the prize, down to half.
- A quest step that points to a page ticks itself when that page is done. The rest are ticked by hand.
- The piece and where it stands are saved with progress (`p` and `w` in the compact form).

**The program page** (`reference/program/program-map.json` for the words, `engine/program.js` for the rules, `app/program.js` for the screen): the five stages of the life cycle, the courses and reviews in each, what is still to come, and one path for each of the ten roles in the vendored lifecycle series. A path takes some courses in full and only the `basics` lessons of the rest. The validator fails if a course, review or role is left out. When a new course is written, add its track to `order`, `basics`, a stage and the paths, and take its line out of `planned`. Hours are added up from the lessons' `minutes`. The picked role is saved with progress (`r`).

**Skills** (`reference/competencies/incose-secf.json` for the list and the tags, `engine/skills.js` for the rules, `app/skills.js` for the screens): 36 competencies in five groups, named after the INCOSE Systems Engineering Competency Framework. Each lesson has one main skill, and a second one only if it really teaches it. Topics stay in their review courses, and the skill page lines them up. The usual terms ("functional decomposition", "RVTM") are search words. A skill with three or more main lessons has a badge, "Explored: ...", because lessons can start a skill but not prove it. All words except the names are ours. The validator fails when a lesson has no skill. After changing a tag, run `node tools/skills-table.mjs` to rebuild `docs/SKILL-TAGS.md`, the table a person checks.

**Lesson cards** (`engine/cards.js` for the split, `app/deck.js` for the screen): a lesson's `body` is cut into cards when it is shown, so authors write one text. Each `##` heading starts a card, and a section over about 75 words goes on over more cards. A table with more than six rows becomes tiles to turn over. Each quiz question is its own card. It turns over to show the answer and the reason, and missed cards can be played again. "See it as one page" shows all the reading at once. A `rate-items` exercise is a judge's table (`app/judge.js`): each statement is a card to stamp, then turn over to see the expert's answer. The score counts when the last card is turned. The place in a deck is kept for the visit only. It is not saved with progress.

Rules carried over from `ipb_viz`: nothing is locked (the UI says "Best after"), `buildsOn` has no cycles, and a test fails when the catalog names something that does not exist.

Saved progress uses an append-only slot registry (`content/_slots.json`) so a long course fits in a SCORM 1.2 `suspend_data` string (about 4 KB). Ids are only ever appended. The validator fails if a content id has no slot (`--update-slots` appends it).

## 5. Arena link to the Workbench

- **Practice.** A concept or capstone can carry an `arena` task: a Workbench page, a starter pack, plain instructions, and optional `routeParams` (such as `{"cdrlView": "n2", "n2Diagram": "documents"}`) that open one view inside the page.
- **The project.** A lesson can carry a `work` block (`$defs/work` in the schema): the task, a paper version, one good answer, a task for each role, and the name of a check. `app/workshop.js` shows it as the "Your turn" card. The course "One project, cradle to grave" uses it. Its plan is `docs/ONE-PROJECT-PLAN.md`.
- **The check.** The learner exports their data in the Workbench and chooses the file here. `engine/work-check.js` reads it in the page. The file is not stored or sent, and the page's policy blocks outside connections. The checks look at facts (a parent, a number, a planned check), and say that they can't judge the words. `tests/fixtures/pump-project.json` came out of the real Workbench, so a change in its export shows up as a failed test once the fixture is made again.
- **What the check relies on in the Workbench:** starter pack `pump-test-stand-start` with the requirement id `pump-need`, the role ids `role-software-design`, `role-electrical` and `role-mechanical`, and the fields `parentRequirementId`, `ownerRoleId`, `typeDetails.performanceParameters`, `verificationEvents[].method`, and `interfaces[].scope` and `description`.
- **Links.** `data-schema/arena-apps.json` holds one web address for each app. It is data, because rule B5 allows no outside host in `app/` or `engine/`. `arenaUrl()` in `app/main.js` adds `?tab=`, `&starterPack=` and any `routeParams`. An app with no address shows the instructions without a button. **For an on-prem deployment, change the address in that one file and build again.** On the Workbench side, see its `docs/cdrl-path/DECISIONS.md` #100. Only the first Workbench chapter of the project loads the pack, because loading it again would replace the learner's work.

## 6. Delivery and LMS (Moodle on AppStream)

- Same approach as `ipb_viz`: build the static app and package it as HTML5, SCORM 1.2, SCORM 2004 and H5P.
- Progress goes through one storage adapter with two backends: browser storage and SCORM `suspend_data`. SCORM 1.2 allows roughly 4 KB, so state must be compact (a bitset over catalog order).
- Report to the LMS with a short completion code and a track check, not the whole quest state.
- Tried on 2026-12-25 in a local Moodle 4.5.17 with PostgreSQL. For both SCORM versions a student could launch the course, leave, come back with progress intact, finish the track, and have Moodle store the SCORM status `completed`. Moodle's own activity completion was switched off in that test. To use it, the course owner sets the activity to complete on status "Completed". The first try showed SCORM 2004 losing all progress on return; `cmi.exit = suspend` fixed it, and a test guards it.
- One package per course (`--track`): the LMS completes on that track alone. Tried the same day in the same Moodle with SSR as SCORM 1.2 and PDR as SCORM 2004. Each package still contains all content, and its progress is separate from the other packages.
- Moodle records no score and no time spent, because the course does not send them yet.
- H5P (`tools/package-h5p.mjs`): content only, as ipb_viz's Training center does (its `training-package.js`). Each course becomes one `.h5p`, an `H5P.Column` holding every step of every tier in order: a lesson is `H5P.AdvancedText` (the same Markdown subset as the app, escaped, tables as lists because AdvancedText drops table tags) and one `H5P.MultiChoice` per knowledge-check question; a boss is two `H5P.MultiChoice` (what is wrong, how to fix it, against its two `decoys`), the same two rounds as the app; a quest is its step list; a rate-it exercise is a worked example with the expert key, not scored; the capstone brief comes last, not scored. Each lesson also becomes its own `.h5p`. Without `--track` the output is one ZIP of all of them with a README; with `--track` it is one `.h5p` for that course. `--overlay` fills the tokens, as for the build. The platform supplies the libraries; the versions are those in the H5P project's `library.json` files on 2027-01-01. The H5P form has no saved quest progress, XP or Workbench check, and gives no track code, because the code depends on the learner's name.
- The H5P look (`engine/h5p-look.js`, `templates/h5p/`, `docs/H5P-LOOK.md`): a template sets the colors, font, corners and brand words. The files carry what H5P's content check keeps (brand words, colored text, class hooks); the rest is platform CSS that sets H5P's `--h5p-theme-*` variables, for Moodle's H5P Custom CSS setting. `--template` picks another template.
- The H5P files have not been loaded in any H5P platform yet. `tests/h5p.test.mjs` checks them against the library fields and the HTML tags H5P's own content check keeps.
- Not yet verified on the target system: Moodle version, accepted SCORM/H5P versions, AppStream restrictions on content.

## 7. Phases

1. Foundation. Done so far: skeleton, schema, boundary check, CI, minimal engine (XP, levels, starter quests, tracks, badges, daily challenges, streaks, rate-items and knockout exercises), browser and SCORM storage, SCORM 1.2 and 2004 packager, H5P packager, headless-browser smoke test. The SRR, SFR, SSR, PDR, CDR, TRR and SVR/FCA courses are migrated (`docs/SRR-MIGRATION.md`, `docs/SFR-MIGRATION.md`, `docs/SSR-MIGRATION.md`, `docs/PDR-MIGRATION.md`, `docs/CDR-TRR-SVR-MIGRATION.md`). The PRR, PCA and ISR courses are new (`docs/PRR-PCA-ISR-COURSES.md`). The Team course keeps the lasting ideas from IPPDTraining (`docs/IPPD-MIGRATION.md`); its map region is `program`. Still to do: subject-matter review of them, and a trial on the target Moodle.
2. Content migration: SoYouWantSETRs reference data, first track and capstone.
3. Arena integration with the Workbench: started. Chapters 1 to 4 of One project work end to end.
4. LMS testing, remaining tracks, daily challenges, level card, optional ipb_viz side quest.
