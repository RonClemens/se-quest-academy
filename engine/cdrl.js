import { didUrl } from "./dids.js";
// The entry and exit words for a document at a review. tools/cdrl.mjs explains the rule.
const WORDS = { DRAFT: ["Draft sent in", "Comments settled"], FINAL: ["Ready to approve", "Approved"], UPDATE: ["Current version", "Still current"], EARLY: ["Due early, no set review", "Kept up to date"] };
/** states: the document's states at one review, oldest first, e.g. ["DRAFT", "FINAL"]. */
export const entryExit = states => states?.length ? { entry: WORDS[states[0]][0], exit: WORDS[states.at(-1)][1] } : null;
/** One letter per cell for the wide table. */
export const cellCode = states => states?.length ? states.map(s => s[0]).join("/") : "";
const quote = v => /[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v;
/** The whole list as rows: two columns (entry, exit) for each review. */
export function cdrlTable(cdrls) {
  const ev = cdrls.events.filter(e => e.due), group = id => cdrls.groups.find(g => g.id === id).name;
  const head = ["Type", "Short name", "Title", "DID", "DID page", "DID date", "Web check", "Listed in source model", ...ev.flatMap(e => [`${e.abbr} entry`, `${e.abbr} exit`]), "Other timing", "Note", "What it is for", "Why it belongs there", "Written from", "Used to write"];
  const rows = cdrls.rows.map(r => [group(r.group), r.abbr, r.title + (r.level ? ` (${r.level})` : ""), r.did ?? "No DID", didUrl(r.did, cdrls.dids) ?? "", r.date ?? "", CHECK[r.check], r.origin === "model" ? "Yes" : "No",
    ...ev.flatMap(e => { const x = entryExit(r.at[e.id]); return x ? [x.entry, x.exit] : ["", ""]; }), otherTiming(r), r.note ?? "", r.purpose ?? "", r.whyHere ?? "", (r.from ?? []).join("; "), (r.feeds ?? []).join("; ")]);
  return [head, ...rows];
}
export const cdrlCsv = cdrls => cdrlTable(cdrls).map(r => r.map(quote).join(",")).join("\r\n") + "\r\n";
/** Tabs between cells: what a spreadsheet expects from the clipboard. */
export const cdrlTsv = cdrls => cdrlTable(cdrls).map(r => r.join("\t")).join("\n");
export const CHECK = { confirmed: "Active", updated: "Active, updated", cancelled: "Cancelled", none: "No DID exists" };
const STATE = { DRAFT: "Draft", FINAL: "Final", UPDATE: "Update" };
export const otherTiming = r => r.other.map(o => `${STATE[o.state]}: ${o.when}`).join("; ");
