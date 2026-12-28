# Contract documents (CDRLs) and their DIDs

**In the app:** Reference, then Documents for each review (`#/documents`). The full report is `#/documents/report`.

**To share it:** `node tools/cdrl-report.mjs` writes a web page and a spreadsheet to `dist-report/`.

## Where each fact comes from

| Fact | Source |
|---|---|
| Which documents, and draft, final or update at each review | The vendored SE Workbench CDRL model (`data-schema/vendored/se-workbench/cdrl-model.json`), never edited here |
| DID number, revision, title, date, active or cancelled | ASSIST-QuickSearch, looked up one by one on the date in `checkedOn` |
| Design input or design output, and the other types | `reference/cdrl/did-catalog.json`. The model sorts by discipline, so this grouping is ours and needs review |
| `decided` | A recorded course decision the model does not hold |

## Entry and exit

The model says a document is a draft, final or updated **at** a review. It does not say entry or exit. Its own state meanings give the rule:

| State | To start | To finish |
|---|---|---|
| Draft ("submitted for government review ahead of" the event) | Draft sent in | Comments settled |
| Final (approved or baselined at the event) | Ready to approve | Approved |
| Update (kept in step after final) | Current version | Still current |

The rule is ours and needs review.

## Open points

- The model has the CM plan final at the SRR. A course decision has it approved to exit the SSR. The page shows the model's date and a note.
- The LORA report DID, DI-SESS-81901, is cancelled in ASSIST with no replacement.
- Added documents (`added: true`) have no review unless `decided` gives one.
- The source model in the SE Workbench still has the older DIDs. Fix them there, then vendor it again.

## To check the DIDs again

Look up each number in ASSIST-QuickSearch, change `did`, `date`, `title` and `check` in the catalog, and set `checkedOn`. `tests/cdrl.test.mjs` fails if `check` does not fit the difference from the model.
