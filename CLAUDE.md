# CLAUDE.md

Quest-based SE training. Public repo: **never commit program-specific (PDKM) content, real names, CUI, or verbatim government text that a person has not reviewed.** Read `docs/ARCHITECTURE.md` first.

- Before pushing: `npm run check` (validate content, unit tests, boundary check). For any UI change also run `NODE_PATH=/opt/node22/lib/node_modules node tests/browser-smoke.mjs` after `npm run build`. A passing unit test is not enough for UI work; the smoke test found a real bug the unit tests missed.
- New content id: add the document, then `node tools/validate-content.mjs --update-slots`. Never reorder or reuse ids in `content/_slots.json`.
- Done state: test `done[id] !== undefined`, never truthiness (a score of 0 is still done).
- SETR event names and order come from the vendored PKM file under `data-schema/vendored/`. Do not hand-edit it; change it upstream in `udm-exchange`.
- Content text is plain language, short sentences. Program-specific wording uses `{{pdkm:Key|generic fallback}}`.
- Lessons that lean on a guidance document list the alternatives in `guidance` (owner's rule: the contract's work statement decides which guide applies). Never teach one guide as the only one.
- The page must keep `connect-src 'none'` and load nothing from another host.
- Push feature branches. Do not push to `main` without the owner's say-so.
