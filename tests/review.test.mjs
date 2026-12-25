// Review panel helpers and tools/apply-review.mjs, against the real content.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadBundle } from "../tools/build.mjs";
import { listFields, applyEdit, fingerprint, isGenerated } from "../review/fields.js";
import { readEdits, applyAll } from "../tools/apply-review.mjs";

const b = loadBundle();
const all = [...b.concepts, ...b.lessons, ...b.quests, ...b.exercises, ...b.tracks, ...b.setrReference];
const copy = id => structuredClone(all.find(d => d.id === id));
const edit = (f, proposed) => ({ path: f.path, block: f.block, original: f.text, proposed });

test("every field of every document can be changed and changed back", () => {
  let n = 0;
  for (const d of all) {
    const fields = listFields(d); assert.ok(fields.length, d.id);
    for (const f of fields) {
      const x = structuredClone(d);
      const r = applyEdit(x, edit(f, "Zebra text"));
      if (r === "conflict") { assert.ok(fields.filter(g => g.path === f.path && g.text === f.text).length > 1); continue; }
      assert.equal(r, "applied", `${d.id} ${f.path}`);
      assert.notEqual(fingerprint(x), fingerprint(d)); n++;
      assert.equal(applyEdit(x, { ...edit(f, f.text), original: "Zebra text" }), "applied");
      assert.deepEqual(x, d, `${d.id} ${f.path}`);
    }
  }
  assert.ok(n > 2500, String(n));
});

test("an edit never overwrites text that changed, and finds a part that moved", () => {
  const d = copy("pdr-intro"), f = listFields(d).find(x => x.path === "body" && x.block === 2);
  const moved = structuredClone(d); moved.body = "A new first part.\n\n" + moved.body;
  assert.equal(applyEdit(moved, edit(f, "Changed.")), "applied"); assert.match(moved.body, /^A new first part\.\n\n/); assert.match(moved.body, /\n\nChanged\.\n\n/);
  const other = structuredClone(d); other.body = other.body.replace(f.text, "Someone else changed this.");
  assert.equal(applyEdit(other, edit(f, "Changed.")), "conflict"); assert.match(other.body, /Someone else/);
  const gone = structuredClone(d); assert.equal(applyEdit(gone, edit(f, "")), "applied"); assert.ok(!gone.body.includes(f.text));
  assert.equal(applyEdit(d, { path: "title", block: null, original: d.title, proposed: " " }), "empty");
});

test("edits cannot reach ids, the answer key or odd paths", () => {
  for (const path of ["id", "kind", "meta/origin", "check/questions/0/id", "check/questions/0/answer/0", "steps/0/ref", "__proto__/x", "constructor/name"]) assert.equal(applyEdit(copy("pdr-intro"), { path, block: null, original: "x", proposed: "y" }), "missing", path);
});

test("apply-review reads each input form, skips finished edits and generated lessons", () => {
  const d = copy("pdr-intro"), g = all.find(isGenerated), e = { item: d.id, status: "open", at: "1", ...edit(listFields(d)[0], "New") };
  const rows = [{ id: "a", data: e }, { id: "b", data: { ...e, status: "applied" } }, { id: "c", data: { item: g.id, status: "open", at: "2", ...edit(listFields(g)[0], "New") } }, { id: "d", data: { item: d.id, status: "open", at: "3", path: null, note: "Hello" } }, { id: "e", data: { ...e, item: "nope", at: "4" } }];
  for (const text of [JSON.stringify(rows), rows.map(r => JSON.stringify(r)).join("\n"), JSON.stringify({ format: "seqa-review", edits: rows.map(r => ({ id: r.id, ...r.data })) })]) {
    const docs = new Map(all.map(x => [x.id, structuredClone(x)]));
    assert.deepEqual(applyAll(docs, readEdits(text)).map(r => [r.id, r.result]), [["a", "applied"], ["c", "generated"], ["d", "comment"], ["e", "missing"]]);
    assert.equal(docs.get("pdr-intro").title, "New");
  }
});

test("focus questions point at real items; the normal page has no panel", () => {
  const ids = new Set(all.map(d => d.id));
  for (const id of Object.keys(JSON.parse(readFileSync(new URL("../review/focus.json", import.meta.url), "utf8")))) assert.ok(ids.has(id), id);
  const page = readFileSync(new URL("../app/index.html", import.meta.url), "utf8");
  assert.doesNotMatch(page, /review/); assert.match(page, /connect-src 'none'/);
});
