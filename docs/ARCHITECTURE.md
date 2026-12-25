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
- To do in phase 1: a boundary check like `ipb_viz` `tools/boundary-check.mjs`, run in CI and as a git hook, and a strict Content-Security-Policy with no outside hosts.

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

Rules carried over from `ipb_viz`: nothing is locked (the UI says "Best after"), `buildsOn` has no cycles, and a test fails when the catalog names something that does not exist.

## 5. Arena link to the Workbench

A concept can carry an `arena` task: Workbench page, a starter pack (`baseline-a-quickstart`, `fully-populated-example`), plain instructions, and optional declarative `verify` checks. A learner could export their Workbench data and upload it for the checks to run in the browser. This is a design idea only. I have not confirmed the Workbench export format is stable enough to check against.

## 6. Delivery and LMS (Moodle on AppStream)

- Same approach as `ipb_viz`: build the static app and package it as HTML5, SCORM 1.2, SCORM 2004 and H5P.
- Progress goes through one storage adapter with two backends: browser storage and SCORM `suspend_data`. SCORM 1.2 allows roughly 4 KB, so state must be compact (a bitset over catalog order).
- Report to the LMS with a short completion code and a track check, not the whole quest state.
- Not yet verified: Moodle version, accepted SCORM/H5P versions, AppStream restrictions on content.

## 7. Phases

1. Foundation: this skeleton, schema, boundary check, minimal engine, first SCORM package, one SETR_Trng course (SSR) migrated end to end.
2. Content migration: other SETR courses, SoYouWantSETRs reference data, durable IPPD concepts, first track and capstone.
3. Arena integration with the Workbench.
4. LMS testing, remaining tracks, daily challenges, level card, optional ipb_viz side quest.
