// The document list agrees with the vendored CDRL model, and the entry and exit rule holds.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildCdrls } from "../tools/cdrl.mjs";
import { entryExit, cdrlTable } from "../engine/index.js";
const read = p => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const model = read("data-schema/vendored/se-workbench/cdrl-model.json"), pkm = read("data-schema/vendored/pkm/setr-events.json"), c = buildCdrls(), row = id => c.rows.find(r => r.id === id);

test("every document in the model is listed, and only added ones are not in it", () => {
  const ids = new Set(c.rows.map(r => r.id.replace(/-(SYSTEM|CONFIGURATION_ITEM)$/, "")));
  for (const n of [...model.nodes, ...model.change_request_mechanisms.objects]) assert.ok(ids.has(n.id), n.id);
  for (const r of c.rows.filter(r => r.origin === "added")) { assert.ok(!model.nodes.some(n => n.id === r.id), r.id); assert.deepEqual(Object.keys(r.at), r.decided ?? [], `${r.id} has a review the model does not give`); }
});
test("each draft and final in the model's own summary shows at the same review", () => {
  for (const [event, list] of Object.entries(model.station_summary_by_setr_event)) for (const s of list) {
    if (event === "SRR" && s === "SSPP(draft)") continue;   // the model sets this draft 3 months after contract award, not at the SRR
    const [, id, level, state] = s.match(/^(\w+?)(?:\[(\w+)\])?\((\w+)\)$/), r = row(id + (level ? (level === "SYS" ? "-SYSTEM" : "-CONFIGURATION_ITEM") : ""));
    assert.ok(r?.at[event]?.includes(state.toUpperCase()), `${event} ${s}`);
  }
  for (const id of ["ASR", "ISR"]) assert.equal(c.events.find(e => e.id === id).due, 0, `${id} carries no documents`);
});
test("a DID marked newer really differs from the model, and one marked active does not", () => {
  const base = d => d.replace(/[A-Z]$/, "");
  for (const r of c.rows.filter(r => r.did && r.origin === "model" && r.check !== "cancelled")) {
    const m = r.modelDid, differs = !m || base(m) !== base(r.did) || (/[A-Z]$/.test(m) && m !== r.did);
    assert.equal(r.check === "updated", differs, `${r.id}: model ${m}, list ${r.did}`);
  }
  const one = c.rows.filter(r => r.did).map(r => r.did); assert.equal(new Set(one).size, one.length, "each DID is listed once");
});
test("entry and exit words", () => {
  assert.deepEqual(entryExit(row("SRS").at.SSR), { entry: "Draft sent in", exit: "Comments settled" });
  assert.deepEqual(entryExit(row("SRS").at.PDR), { entry: "Ready to approve", exit: "Approved" });
  assert.deepEqual(entryExit(row("CMP").at.SRR), { entry: "Draft sent in", exit: "Approved" });
  assert.equal(entryExit(undefined), null);
});
test("every review has a PKM id, and the spreadsheet has one width", () => {
  for (const e of c.events) assert.ok(pkm.events.some(x => x.id === e.setr), e.id);
  const t = cdrlTable(c); assert.equal(t.length, c.rows.length + 1); assert.ok(t.every(r => r.length === t[0].length));
});
