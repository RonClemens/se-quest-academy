# Reviewing the content in the app

The review copy is the normal app plus a **Guide / Test** panel. The panel docks on the right, pops out as a window you can drag, or hides. The app stays usable beside it.

On a phone it starts closed, with a **Guide / Test** button in the corner. The feature list and the note box use the whole screen. Picking a feature shrinks the panel to a slim bar with one step at a time, so the app stays in view. **More** or a swipe up shows all the steps and the screenshot. A step in `review/features.json` can have a `phone` version when it works differently there.

The switch at the top picks **Guide** (learn it) or **Test** (try it and say if it works).

| Tab | In Guide | In Test |
|---|---|---|
| Features | What each app feature is for, a screenshot, the steps, and "Show me", which outlines the spot in the live app | The same steps, each with Works or Problem |
| Content | How to check the open lesson, open questions for the reviewer, progress | A few checks, "Looks right" or "Needs changes", and all text in the item, hidden text too |
| Feedback | Every suggested change, problem and comment, its state, and replies | The same |

**The steps follow you.** The panel shows the feature and step that belong to the page you are on, and "Also on this page" lists the others. A step that is not ready says what comes **First**, with **Take me there**. **Works** opens up once the step has been tried. **Problem** is always open, for a step you cannot reach. What was tried is kept for the visit, and starts again with a new build.

**Pick text to change** turns a tap on the page into an edit of that exact piece of text. The page shows the new text at once.

The feature guides are data in `review/features.json`. When a feature of the app is added or changed, change its guide in the same commit. A step's `id` must stay the same, because test results are saved under it. Changing `do` or `see` asks for a new test.

Each step also says where it fits (`review/steps.js` has the rules):

- `on`: the page where you do it. The feature's `on` is the default. `then`: a page the step may take you to.
- `needs`: what must come first. A step id, or `do`, `done`, `at`, and a page to `open` or a button to `press`.
- `done`: the sign that it was tried: `at` (something on screen, with optional `text`), `click`, `hash` or `returned`. Leave it out for a question of opinion.

`tests/review-steps.mjs` plays every feature this way. Add to it when you add a feature.

## Where it runs

`node tools/build.mjs --review` writes `dist-review/`. Then `node tools/review-shots.mjs` takes the screenshots from the real app. It fails if a step points at something the app no longer has. Only this build has the panel. The normal build and the SCORM packages keep `connect-src 'none'` and contain no panel code. The review build refuses a program overlay, because the copy must hold public text only.

It is published as a private claude.ai artifact that declares the `db` and `assets` capabilities. **Add screenshots** (or paste) needs `assets`. Opened anywhere else, the panel saves in that browser only, and **Copy all** gives the edits as text.

## Data

- `edits/<id>`: `item` (course text) or `feature` and `step` (the app), `page`, `screen`, `path`, `block`, `label`, `original`, `proposed`, `note`, `question`, `shots` (picture ids), `status`, `reply`, `build`, `at`. `status` is `open`, `applied`, `question` or `declined`.
- `reviews/<item id>`: `verdict` (`ok`, `changes`), `checks`, `print` (a fingerprint of the text that was tested), `build`, `at`.

- `features/<feature id>`: `steps` (step id to `ok` or `bad`), `print`, `build`, `at`.

Pictures are assets of the artifact, not files in this repo. An edit lists their ids in `shots`. The panel makes them smaller first, which also removes hidden details such as a place. Never commit them: a screenshot can show private things.

Keep these names. Saved reviews must still load after the page is updated.

## Picking up the edits

1. Read `edits`, `reviews` and `features` from the artifact's database and save the edits to a file outside the repo. Look at the pictures in `shots` too (`read_asset`).
2. `node tools/apply-review.mjs edits.json` shows what each open edit would do. Read every one. `conflict` means the text changed since the reviewer saw it. `generated` means the fix belongs in `tools/role-lessons.mjs` or the Workbench data. `app` is feedback on how the app works: fix the code and add a test. `comment` needs a person or Claude to act on it.
3. `--write` changes the files. Then handle the comments and answers by hand, and carry a change to other lessons that say the same thing.
4. `npm run check`, build, smoke test, commit, push. The owner approved pushing each round of their review edits to `main` once the tests pass (2026-12-25). Other work still needs their say-so.
5. Publish the review copy again. After that, set each edit to `applied`, `question` or `declined`, with a short `reply`.

A "Looks right" result is the reviewer's note. It does not fill in `meta.reviewed`; only a person can ask for that.

## Tests

`tests/review.test.mjs` changes and restores every piece of text in the course. `tests/review-browser.mjs` drives the panel in a browser with a stand-in store.
