#!/usr/bin/env node
// Puts edits saved in the review panel into the content files. A person or Claude reads them first.
//   node tools/apply-review.mjs edits.json            show what would happen
//   node tools/apply-review.mjs edits.json --write    change the files
// Reads the panel's "Copy all" text, a JSON array, or one JSON document per line ({ id, data }).
// Result "app" is feedback on how the app works: fix it in app/, engine/ or review/.
// Only edits with status "open" are used. Never overwrites text that changed after the reviewer saw it, and never edits generated lessons.
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { applyEdit, isGenerated } from "../review/fields.js";

const root = join(fileURLToPath(import.meta.url), "..", "..");

export function readEdits(text) {
  let v; try { v = JSON.parse(text); } catch { v = text.split("\n").filter(l => l.trim().startsWith("{")).map(l => JSON.parse(l)); }
  const list = Array.isArray(v) ? v : v.edits ?? v.documents ?? v.docs ?? [v];
  return list.map(d => d.data ? { id: d.id, ...d.data } : d).filter(e => e.item || e.feature);
}
/** Applies edits to documents held in a Map(id -> doc). Returns one result per open edit. */
export function applyAll(docs, edits) {
  return edits.filter(e => e.status === "open").sort((a, b) => String(a.at).localeCompare(String(b.at))).map(e => {
    const doc = docs.get(e.item);
    const result = e.feature ? "app" : !doc ? "missing" : !e.path || e.proposed === e.original ? "comment" : isGenerated(doc) ? "generated" : applyEdit(doc, e);
    return { id: e.id, item: e.item ?? `feature ${e.feature}${e.step ? "/" + e.step : ""}`, label: e.label, note: e.note || null, screenshots: e.shots ?? [], question: e.question || null, result };
  });
}
function main() {
  const file = process.argv[2]; if (!file) { console.error("usage: node tools/apply-review.mjs edits.json [--write]"); process.exit(2); }
  const docs = new Map(), files = new Map(), before = new Map();
  const walk = d => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (n.endsWith(".json") && !n.startsWith("_")) { const j = JSON.parse(readFileSync(p, "utf8")); docs.set(j.id, j); files.set(j.id, p); before.set(j.id, JSON.stringify(j)); } } };
  walk(join(root, "content")); walk(join(root, "reference"));
  const out = applyAll(docs, readEdits(readFileSync(file, "utf8")));
  for (const r of out) console.log(JSON.stringify(r));
  const touched = [...docs].filter(([id, d]) => JSON.stringify(d) !== before.get(id));
  if (process.argv.includes("--write")) for (const [id, d] of touched) { writeFileSync(files.get(id), JSON.stringify(d, null, 2) + "\n"); console.log("wrote " + relative(root, files.get(id))); }
  else console.log(`${touched.length} file(s) would change. Add --write to change them.`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
