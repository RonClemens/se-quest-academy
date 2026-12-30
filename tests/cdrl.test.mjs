// The document list agrees with the vendored CDRL model, and the entry and exit rule holds.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildCdrls } from "../tools/cdrl.mjs";
import { entryExit, cdrlTable } from "../engine/index.js";
const read = p => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const model = read("data-schema/vendored/se-workbench/cdrl-model.json"), pkm = read("data-schema/vendored/pkm/setr-events.json"), c = buildCdrls(), row = id => c.rows.find(r => r.id === id);

test("every document in the model is listed, and only added ones are not in it", () => {
  const ids = new Set(c.rows.map(r => r.id.replace(/-(SYSTEM|CONFIGURATION_ITEM|OUTSIDE|INSIDE)$/, "")));
  for (const n of [...model.nodes, ...model.change_request_mechanisms.objects]) assert.ok(ids.has(n.id), n.id);
  for (const r of c.rows.filter(r => r.origin === "added")) { assert.ok(!model.nodes.some(n => n.id === r.id), r.id); assert.deepEqual(Object.keys(r.at), r.decided ?? [], `${r.id} has a review the model does not give`); }
});
test("each draft and final in the model's own summary shows at the same review", () => {
  for (const [event, list] of Object.entries(model.station_summary_by_setr_event)) for (const s of list) {
    if (event === "SRR" && s.startsWith("CMP(")) continue;   // a course decision: due early, with no set review
    const [, id, level, state] = s.match(/^(\w+?)(?:\[(\w+)\])?\((\w+)[^)]*\)$/), r = row(id + (level ? (level === "SYS" ? "-SYSTEM" : "-CONFIGURATION_ITEM") : id === "ICD" ? "-OUTSIDE" : ""));
    assert.ok(r?.at[event]?.includes(state.toUpperCase()), `${event} ${s}`);
  }
  for (const id of ["ASR", "ISR"]) assert.equal(c.events.find(e => e.id === id).due, 0, `${id} carries no documents`);
});
test("each DID agrees with the model, and so does its version note", () => {
  const src = new Map([...model.nodes, ...model.change_request_mechanisms.objects].map(n => [n.id, n]));
  for (const r of c.rows.filter(r => r.did && r.origin === "model")) {
    const n = src.get(r.id.replace(/-(OUTSIDE|INSIDE)$/, "")), v = n.did_version_update; assert.ok(v, `${r.id} has no version note`);
    if (r.id !== "FCA_PCA_evidence") assert.equal(n.did, r.did, r.id);   // the model keeps the audit record as "not a DID"
    const want = v.change === "CANCELLED" ? "cancelled" : /CHANGED|NUMBER/.test(v.change) || r.id === "FCA_PCA_evidence" ? "updated" : "confirmed";
    assert.equal(r.check, want, `${r.id}: ${v.change}`);
  }
  const one = c.rows.filter(r => r.did && r.id !== "ICD-INSIDE").map(r => r.did); assert.equal(new Set(one).size, one.length, "each DID is listed once");
});
test("every model document says what it is for, why it is there, and what it connects to", () => {
  const nodes = c.rows.filter(r => model.nodes.some(n => n.id === r.id.replace(/-(SYSTEM|CONFIGURATION_ITEM|OUTSIDE|INSIDE)$/, "")));
  for (const r of nodes) assert.ok(r.purpose && r.whyHere && r.from && r.feeds, r.id);
  assert.deepEqual([row("SSS").from, row("SSS").reach, row("SAR").feeds, row("SAR").reach], [["CDD"], 42, [], 0]);
  assert.ok(row("SRS").feeds.includes("SDD") && row("SDD").from.includes("SRS"));
});
test("entry and exit words", () => {
  assert.deepEqual(entryExit(row("SRS").at.SSR), { entry: "Draft sent in", exit: "Comments settled" });
  assert.deepEqual(entryExit(row("SRS").at.PDR), { entry: "Ready to approve", exit: "Approved" });
  assert.deepEqual(entryExit(row("RPP").at.SRR), { entry: "Draft sent in", exit: "Approved" });
  assert.deepEqual(entryExit(row("SSS").at.SRR), { entry: "Draft sent in", exit: "Approved" });
  assert.deepEqual(entryExit(row("SSS").at.SFR), { entry: "Current version", exit: "Still current" });
  assert.deepEqual(entryExit(row("CMP").at.SRR), { entry: "Due early, no set review", exit: "Kept up to date" });
  assert.equal(entryExit(undefined), null);
});
test("the interface control document starts at the SRR for the outside, and at the SFR for the inside", () => {
  const out = row("ICD-OUTSIDE").at, inside = row("ICD-INSIDE").at;
  assert.deepEqual([out.SRR, inside.SRR, out.SFR, inside.SFR], [["DRAFT"], undefined, ["DRAFT"], ["DRAFT"]]);
  for (const at of [out, inside]) assert.deepEqual([at.PDR, at.CDR], [["FINAL"], ["UPDATE"]]);
  for (const at of [out, inside, row("IDD").at]) assert.deepEqual(at.PCA, ["UPDATE"]);   // the audit needs current interface papers
});
test("every review has a PKM id, and the spreadsheet has one width", () => {
  for (const e of c.events) assert.ok(pkm.events.some(x => x.id === e.setr), e.id);
  const t = cdrlTable(c); assert.equal(t.length, c.rows.length + 1); assert.ok(t.every(r => r.length === t[0].length));
});
