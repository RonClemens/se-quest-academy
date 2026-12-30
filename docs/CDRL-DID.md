# Contract documents (CDRLs) and their DIDs

**In the app:** Reference, then Documents for each review (`#/documents`). The full report is `#/documents/report`.

**To share it:** `node tools/cdrl-report.mjs` writes a web page and a spreadsheet to `dist-report/`.

## Where each fact comes from

| Fact | Source |
|---|---|
| What a contract document is | PKM, the Process Knowledge Model: the `CDRLItem` entity |
| Which documents, and draft, final or update at each review | The vendored SE Workbench CDRL model (`data-schema/vendored/se-workbench/cdrl-model.json`), never edited here |
| DID number, revision, title, date, active or cancelled | ASSIST-QuickSearch, looked up one by one on the date in `checkedOn` |
| Design input or design output, and the other types | `reference/cdrl/did-catalog.json`. The model sorts by discipline, so this grouping is ours and needs review |
| `decided` | A recorded course decision the model does not hold |
| purpose, why here | From the Workbench's `cdrl-purposes.json`, copied word for word. Added documents have none yet |
| What one contract changes | Not kept here. The SE Workbench saves contract tailoring with the program's own data |

## Entry and exit

The model says a document is a draft, final or updated **at** a review. It does not say entry or exit. Its own state meanings give the rule:

| State | To start | To finish |
|---|---|---|
| Draft ("submitted for government review ahead of" the event) | Draft sent in | Comments settled |
| Final (approved or baselined at the event) | Ready to approve | Approved |
| Update (kept in step after final) | Current version | Still current |
| Early (a course decision, `EARLY`) | Due early, no set review | Kept up to date |

The owner confirmed the rule on 2026-12-28. Everything stays event-driven: no calendar dates.

## Open points

- Settled 2026-12-30: the CM plan is due early, and no one SETR event owns it. The model needs an event, so it stays drawn at the SRR with a note, and the catalog marks it `EARLY`. This replaces the 2026-12-28 answer.
- Settled 2026-12-28: the system specification is approved at the end of the SRR. The model has it final at the SFR, so the catalog marks it `FINAL` at the SRR and `UPDATE` at the SFR.
- Settled 2026-12-29: the LORA report uses DI-PSSS-81872A (the owner's decision). [ASSIST](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=279089) shows it active, last validated 2024-09-11. The old number, DI-SESS-81901, is cancelled.
- Settled 2026-12-29: 17 support and reliability documents now have reviews in the model (`docs/DECISIONS.md`, rows 8f to 8k). Two active DIDs cover the corrosion plan, so both are listed. The Army ground one is `added`, because the model keeps it as an alternative.
- The DI-PSSS (product support) series has more documents that are not listed.
- Added documents (`added: true`) have no review unless `decided` gives one. The owner chose to leave them that way for now.
- The SE Workbench model was brought up to date on 2026-12-28. Each DID there has a `did_version_update` note. `ipb_viz` still has the older copy.

- Settled 2026-12-29: the ICD is approved at the PDR, with full details by the CDR. It is listed twice, for outside and inside connections, because their first drafts come at different reviews (`split` in the catalog). It is still one document type with one DID. Both kinds, and the IDD, are kept up to date through the PCA. The Workbench model holds these dates since v1.44.0.

## Links

Every DID number in the app, the review panel and the report is a link to its official ASSIST record. The PDF is at the bottom of that page. The link goes to the record, not to the PDF, so it still works after a new revision.

- `records` in the catalog holds the ASSIST record number for each DID. `engine/dids.js` finds the numbers in the text, and `app/did-links.js` makes the links. Authors just type the number.
- An old number opens the record that number has now, such as DI-CMAN-81248, now DI-SESS-81248B.
- Buttons and quiz answers keep the number as plain text. A turned card shows its link underneath.
- The links need the internet. The app itself still loads nothing from outside.
- Add a new DID to `records` when a lesson first names it. `tests/dids.test.mjs` fails if you forget.

## To check the DIDs again

Look up each number in ASSIST-QuickSearch. Update the SE Workbench model first, with its version note, and vendor it again. Then change `did`, `date`, `title` and `check` in the catalog, and set `checkedOn`. `tests/cdrl.test.mjs` fails if the two disagree.
