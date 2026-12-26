// Review panel helpers and tools/apply-review.mjs, against the real content.
import test from "node:test";
import assert from "node:assert/strict";
import { PAGES, list, onOf, blocker, pickStep, pageKinds } from "../review/steps.js";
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
  assert.deepEqual(applyAll(new Map(), readEdits(JSON.stringify([{ id: "f", feature: "boss", step: "reveal", status: "open", note: "Broken" }]))).map(r => [r.item, r.result]), [["feature boss/reveal", "app"]]);
});

test("app features: unique ids, and every page they open exists", () => {
  const fs = JSON.parse(readFileSync(new URL("../review/features.json", import.meta.url), "utf8")), ids = new Set(all.map(d => d.id));
  assert.equal(new Set(fs.map(f => f.id)).size, fs.length);
  for (const f of fs) { assert.ok(f.title && f.what && f.steps.length); assert.equal(new Set(f.steps.map(s => s.id)).size, f.steps.length); for (const s of f.steps) { assert.ok(s.do && s.see); if (s.phone) assert.ok(s.phone.do && s.phone.see); } const m = /^#\/(item|track)\/(.+)$/.exec(f.open); if (m) assert.ok(ids.has(m[2]), f.open); }
});

test("test steps: every page name, step id and pattern in the feature guides is real", () => {
  const fs = JSON.parse(readFileSync(new URL("../review/features.json", import.meta.url), "utf8"));
  for (const f of fs) for (const s of f.steps) {
    const at = `${f.id}/${s.id}`;
    for (const k of [...onOf(f, s), ...list(s.then)]) assert.ok(PAGES[k], `${at}: page ${k}`);
    for (const c of [s.done, s.phone?.done, ...list(s.needs).map(n => n.done)].filter(Boolean)) { assert.ok(c.at || c.click || c.hash || c.returned, at); if (c.text) new RegExp(c.text); }
    for (const n of list(s.needs)) typeof n === "string" ? assert.ok(f.steps.some(x => x.id === n && x !== s), at) : assert.ok(n.do && n.done, at);
  }
});

test("test steps: what blocks a step, and which step a page shows", () => {
  const f = { id: "f", open: "#/item/a", on: "lesson", steps: [{ id: "one", do: "Do one", done: { at: "x" } }, { id: "two", do: "Do two", needs: ["one", { do: "Get ready", done: { at: "y" } }], done: { at: "z" } }, { id: "go", do: "Go", then: "board", done: { click: "a" } }] }, g = { id: "g", open: "#/board/b", on: "board", steps: [{ id: "roll", do: "Roll" }] };
  const know = (kinds, met = [], sees = []) => ({ kinds, met: s => met.includes(s.id), sees: c => sees.includes(c.at) });
  assert.deepEqual(blocker(f, f.steps[1], know(["today"])), { do: "Open a lesson.", at: undefined, open: "#/item/a", on: ["lesson"] });
  assert.equal(blocker(f, f.steps[1], know(["lesson"])).do, "Do one");
  assert.equal(blocker(f, f.steps[1], know(["lesson"], ["one"])).do, "Get ready");
  assert.deepEqual(blocker(f, f.steps[1], know(["lesson"], ["one"], ["y"])), { try: true });
  assert.equal(blocker(f, f.steps[1], know(["today"], ["two"])), null); assert.equal(blocker(g, g.steps[0], know(["board"])), null);
  const at = (now, kinds, from, met = [], done = []) => { const r = pickStep([f, g], now, { kinds, from, met: (x, s) => met.includes(s.id), answered: (x, s) => done.includes(s.id) }); return `${r.feature}/${r.step}`; };
  assert.equal(at({ feature: null, step: 0 }, ["board"], []), "g/0"); assert.equal(at({ feature: "g", step: 0 }, ["item", "lesson"], ["board"], [], ["one"]), "f/1");
  assert.equal(at({ feature: "f", step: 0 }, ["board"], ["lesson"], ["go"]), "f/2"); assert.equal(at({ feature: "f", step: 0 }, ["board"], ["board"], ["go"]), "g/0"); assert.equal(at({ feature: "f", step: 2 }, ["board"], ["lesson"]), "f/2");
  assert.equal(at({ feature: "f", step: 1 }, ["nowhere"], []), "f/1");
  assert.deepEqual(pageKinds("#/item/x", () => ({ kind: "lesson", guidance: {} })), ["item", "lesson", "guidance"]); assert.deepEqual(pageKinds("", () => null), ["today"]); assert.deepEqual(pageKinds("#/item/x", () => ({ kind: "exercise", mode: "knockout" })), ["item", "boss"]);
});

test("focus questions point at real items; the normal page has no panel", () => {
  const ids = new Set(all.map(d => d.id));
  for (const id of Object.keys(JSON.parse(readFileSync(new URL("../review/focus.json", import.meta.url), "utf8")))) assert.ok(ids.has(id), id);
  const page = readFileSync(new URL("../app/index.html", import.meta.url), "utf8");
  assert.doesNotMatch(page, /review/); assert.match(page, /connect-src 'none'/);
});
