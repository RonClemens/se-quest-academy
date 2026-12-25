# Reviewing the content in the app

The review copy is the normal app plus a **Guide / Test** panel. The panel docks on the right, pops out as a window you can drag, or hides. On a phone it is a sheet at the bottom. The app stays usable beside it.

| Tab | What it does |
|---|---|
| Guide | How to check the open item, open questions for the reviewer, progress, next item |
| Test | A few checks, "Looks right" or "Needs changes", and a list of all text in the item, hidden text too |
| Edits | Every suggested change, its state, and replies |

**Pick text to change** turns a tap on the page into an edit of that exact piece of text. The page shows the new text at once.

## Where it runs

`node tools/build.mjs --review` writes `dist-review/`. Only this build has the panel. The normal build and the SCORM packages keep `connect-src 'none'` and contain no panel code. The review build refuses a program overlay, because the copy must hold public text only.

It is published as a private claude.ai artifact that declares the `db` capability. Opened anywhere else, the panel saves in that browser only, and **Copy all** gives the edits as text.

## Data

- `edits/<id>`: `item`, `path`, `block`, `label`, `original`, `proposed`, `note`, `question`, `status`, `reply`, `build`, `at`. `status` is `open`, `applied`, `question` or `declined`.
- `reviews/<item id>`: `verdict` (`ok`, `changes`), `checks`, `print` (a fingerprint of the text that was tested), `build`, `at`.

Keep these names. Saved reviews must still load after the page is updated.

## Picking up the edits

1. Read `edits` and `reviews` from the artifact's database and save the edits to a file outside the repo.
2. `node tools/apply-review.mjs edits.json` shows what each open edit would do. Read every one. `conflict` means the text changed since the reviewer saw it. `generated` means the fix belongs in `tools/role-lessons.mjs` or the Workbench data. `comment` needs a person or Claude to act on it.
3. `--write` changes the files. Then handle the comments and answers by hand, and carry a change to other lessons that say the same thing.
4. `npm run check`, build, smoke test, commit, push. The owner approved pushing each round of their review edits to `main` once the tests pass (2026-12-25). Other work still needs their say-so.
5. Publish the review copy again. After that, set each edit to `applied`, `question` or `declined`, with a short `reply`.

A "Looks right" result is the reviewer's note. It does not fill in `meta.reviewed`; only a person can ask for that.

## Tests

`tests/review.test.mjs` changes and restores every piece of text in the course. `tests/review-browser.mjs` drives the panel in a browser with a stand-in store.
