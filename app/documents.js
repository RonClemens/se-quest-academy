// Documents: which contract documents (CDRLs) each review needs, their DID, and the full report. Everything shown comes from
// bundle.cdrls (tools/cdrl.mjs). `el` is passed in, so tools/cdrl-report.mjs can write the same report as a stand-alone page.
import { entryExit, cellCode, otherTiming, cdrlCsv, cdrlTsv, CHECK } from "./engine/index.js";

export function createDocuments({ el, cdrls, toast, framed = false }) {
  const { events, groups, rows } = cdrls, due = events.filter(e => e.due), name = r => r.title + (r.level ? ` (${r.level})` : "");
  const did = r => r.did ? el("span", { class: "did" }, r.did) : el("span", { class: "muted" }, "No DID");
  const table = (head, body, cls) => el("div", { class: "scroll", tabindex: 0 }, el("table", { class: cls }, el("thead", {}, el("tr", {}, head.map(h => el("th", { scope: "col" }, h)))), el("tbody", {}, body)));
  const byGroup = (list, card) => groups.map(g => [g, list.filter(r => r.group === g.id)]).filter(([, l]) => l.length).map(([g, l]) => card(g, l));
  const rule = () => el("ul", {}, el("li", {}, el("strong", {}, "Draft: "), "send the draft in before the review starts. Settle the comments before it ends."),
    el("li", {}, el("strong", {}, "Final: "), "bring it ready to approve. It must be approved before the review ends."),
    el("li", {}, el("strong", {}, "Update: "), "it was approved earlier. Keep it matching the design."),
    el("li", {}, el("strong", {}, "Early: "), "it is due early, but no one review owns it. Your program sets the date. The configuration management plan works this way."));
  const list = l => l.length ? l.join(", ") : "nothing in this list";
  /** What it is for, then why it is due here and which documents it is tied to. */
  const about = r => r.purpose ? [el("p", { class: "for" }, r.purpose), el("details", { class: "whyhere" }, el("summary", {}, "Why here? What is it tied to?"), el("p", {}, r.whyHere),
    el("p", {}, el("strong", {}, "Written from: "), list(r.from)), el("p", {}, el("strong", {}, "Used to write: "), list(r.feeds), r.reach > r.feeds.length ? `. Down the line, ${r.reach} documents come from it.` : ""))] : null;
  const tabs = on => el("div", { class: "row picks", role: "group", "aria-label": "Pick a review" }, due.map(e => el("a", { href: "#/documents/" + e.id, "aria-current": e.id === on ? "page" : null }, e.abbr)));

  function review(id) {
    const e = events.find(x => x.id === id), here = rows.filter(r => r.at[id]), main = here.filter(r => r.at[id].some(s => s !== "UPDATE")), kept = here.filter(r => !main.includes(r));
    const line = r => { const x = entryExit(r.at[id]);
      return el("li", { class: "doc" }, el("div", {}, el("strong", {}, r.abbr), " ", name(r), el("div", { class: "muted" }, did(r), r.check === "cancelled" ? " · Cancelled" : null, r.decided?.includes(id) ? " · Set by a course decision" : null), about(r)),
        el("dl", { class: "inout" }, el("div", {}, el("dt", {}, "To start"), el("dd", {}, x.entry)), el("div", {}, el("dt", {}, "To finish"), el("dd", { class: "right" }, x.exit)))); };
    return el("div", {}, el("p", { class: "crumb" }, el("a", { href: "#/reference" }, "Reference")), el("h2", {}, "Documents for each review"),
      el("p", {}, "A contract lists the documents it wants. Each one is a ", el("strong", {}, "CDRL"), ". The rules for writing it are in a ", el("strong", {}, "DID"), ". Press a DID number to open its official page. The PDF is at the bottom of that page."), tabs(id),
      el("h3", { class: "revname" }, `${e.abbr}: ${e.name}`),
      byGroup(main, (g, l) => el("div", { class: "card" }, el("h3", {}, g.name), el("p", { class: "muted" }, g.plain), el("ul", { class: "plain" }, l.map(line)))),
      kept.length ? el("details", { class: "all kept" }, el("summary", {}, `Already approved. Keep these up to date (${kept.length})`), el("ul", { class: "plain card" }, kept.map(line))) : null,
      el("div", { class: "card" }, el("h3", {}, "The full report"), el("p", {}, "Every document, its DID, and every review on one page. Take it with you as a spreadsheet."), el("a", { href: "#/documents/report", class: "btn" }, "Open the full report")));
  }

  function saveCsv() {
    const a = el("a", { href: URL.createObjectURL(new Blob(["\ufeff" + cdrlCsv(cdrls)], { type: "text/csv" })), download: "cdrl-maturity-report.csv" });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast("Spreadsheet saved to your downloads");
  }

  const copy = () => navigator.clipboard.writeText(cdrlTsv(cdrls)).then(() => toast("Copied. Paste it into a blank spreadsheet"), () => toast("This browser did not allow the copy"));

  /** The report body. Headings, tables and notes only, so it prints well and can stand alone. */
  function reportBody() {
    const one = rows.filter((r, i) => rows.findIndex(x => x.title === r.title) === i), withDid = one.filter(r => r.did), changed = one.filter(r => r.version && r.version.change !== "NO_CHANGE"), placed = rows.filter(r => Object.keys(r.at).length), gone = rows.filter(r => r.check === "cancelled");
    const groupRow = (g, span) => el("tr", { class: "grouprow" }, el("th", { colspan: span, scope: "colgroup" }, g.name));
    return [
      el("h3", {}, "How to read it"), rule(),
      el("p", {}, "Everything here follows the reviews, not calendar dates."),
      el("p", {}, "Your contract decides which documents apply, and when. Use this as a starting point. The SE Workbench can record what your contract changes."),
      el("h3", {}, "1. When each document is due"), el("p", { class: "muted" }, "D = Draft, F = Final, U = Update, E = Due early, with no set review. D/F = sent in as a draft and approved at the same review. ASR and ISR have no documents due."),
      table(["Document", ...due.map(e => e.abbr)], byGroup(placed, (g, l) => [groupRow(g, due.length + 1), l.map(r => el("tr", {}, el("th", { scope: "row" }, r.abbr + (r.level ? ` (${r.level})` : "")), due.map(e => el("td", { class: "mx c-" + (r.at[e.id]?.at(-1) ?? "no").toLowerCase() }, cellCode(r.at[e.id])))))]), "matrix"),
      el("h4", {}, "What each one is for, and why it belongs there"), table(["Document", "What it is for", "Why there", "Written from"], byGroup(one.filter(r => r.purpose), (g, l) => [groupRow(g, 4), l.map(r => el("tr", {}, el("th", { scope: "row" }, r.abbr), el("td", {}, r.purpose), el("td", {}, r.whyHere), el("td", {}, r.from.join(", "))))])),
      el("h3", {}, "2. What each review needs to start and finish"),
      due.map(e => { const here = rows.filter(r => r.at[e.id]), isUpdate = r => r.at[e.id].every(s => s === "UPDATE"), kept = here.filter(isUpdate);
        return [el("h4", {}, `${e.abbr}: ${e.name}`), table(["Document", "DID", "To start", "To finish"], byGroup(here.filter(r => !isUpdate(r)), (g, l) => [groupRow(g, 4),
          l.map(r => { const x = entryExit(r.at[e.id]); return el("tr", {}, el("td", {}, `${r.abbr}: ${name(r)}`), el("td", {}, did(r)), el("td", {}, x.entry), el("td", {}, x.exit)); })])),
          kept.length ? el("p", {}, el("strong", {}, "Already approved, keep up to date: "), kept.map(r => r.abbr + (r.level ? ` (${r.level})` : "")).join(", ")) : null]; }),
      el("h3", {}, "3. Documents that follow another clock"), el("p", {}, "Milestones, safety boards or design changes set these, not a review."),
      table(["Document", "When"], rows.filter(r => r.other.length).map(r => el("tr", {}, el("td", {}, `${r.abbr}: ${name(r)}`), el("td", {}, otherTiming(r))))),
      el("h3", {}, "4. Every DID and its title"),
      el("p", {}, `We looked up each DID in ASSIST, the official list, on ${cdrls.checkedOn}. The date is the newest notice on it.`),
      el("p", {}, `${withDid.length} DIDs: ${withDid.filter(r => r.origin === "model").length} from the source model, and ${withDid.filter(r => r.origin === "added").length} more we found. The extra ones are not tied to a review yet, except where a course decision sets one.`),
      el("p", {}, "Press a DID number to open its official page, with the PDF at the bottom. A DID can change at any time, so look at that page again before you put it in a contract."),
      table(["DID", "Title", "Date", "Web check", "Notes"], byGroup(one, (g, l) => [groupRow(g, 5),
        l.map(r => el("tr", {}, el("td", {}, did(r)), el("td", {}, `${r.title} (${r.abbr})`), el("td", {}, r.date ?? ""), el("td", {}, CHECK[r.check]), el("td", {}, [r.note, r.origin === "added" ? "Not in the source model." : null].filter(Boolean).join(" "))))]), "dids"),
      el("h3", {}, "5. DID version updates"),
      table(["Document", "Was", "Now"], changed.map(r => el("tr", {}, el("td", {}, r.title), el("td", {}, r.version.from ?? "No number"), el("td", {}, r.check === "cancelled" ? "Cancelled" : r.did)))),
      gone.length ? [el("h4", {}, "Cancelled"), el("ul", {}, gone.map(r => el("li", {}, el("strong", {}, `${r.title}, ${r.did}: `), r.note)))] : null,
      el("h3", {}, "Where this comes from"), el("ul", {}, [...new Set(rows.flatMap(r => r.sources))].map(s => el("li", {}, s)))];
  }
  const report = () => el("div", { class: "report" }, el("p", { class: "crumb noprint" }, el("a", { href: "#/documents/" + due[0].id }, "Documents for each review")), el("h2", {}, "Contract documents and when they are due"),
    el("div", { class: "row noprint" }, framed ? null : [el("button", { onclick: () => window.print() }, "Print or save as PDF"), el("button", { class: "secondary", onclick: saveCsv }, "Save as a spreadsheet")],
      el("button", { class: framed ? null : "secondary", onclick: copy }, "Copy for a spreadsheet")), framed ? el("p", { class: "muted noprint" }, "This review copy cannot print or save files. The real app has buttons for both.") : null, reportBody());
  return { reportBody, view: id => id === "report" ? report() : review(due.some(e => e.id === id) ? id : due[0].id) };
}
