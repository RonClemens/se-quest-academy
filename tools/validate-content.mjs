#!/usr/bin/env node
// Validates every content document against schema/content.schema.json and checks cross-references.
// Usage: node tools/validate-content.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const schema = JSON.parse(readFileSync("schema/content.schema.json", "utf8"));
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
ajv.addSchema(schema);
const DEF = { concept: "concept", lesson: "lesson", quest: "quest", exercise: "exercise", track: "track", "setr-event": "setrEvent", "did-catalog": "didCatalog", program: "program", competencies: "competencies", overlay: "overlay" };
// Validate against the one definition the document's `kind` names, so errors are readable.
function validate(d) {
  const def = DEF[d?.kind];
  if (!def) { validate.errors = [{ instancePath: "/kind", message: "unknown or missing kind" }]; return false; }
  const fn = ajv.getSchema(`${schema.$id}#/$defs/${def}`);
  const ok = fn(d);
  validate.errors = fn.errors;
  return ok;
}

function* walk(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (extname(p) === ".json" && !n.startsWith("_")) yield p;
  }
}

const docs = [];
let bad = 0;
for (const root of ["content", "reference", "mock-data"]) {
  for (const f of walk(root)) {
    const d = JSON.parse(readFileSync(f, "utf8"));
    if (!validate(d)) {
      bad++;
      console.error(`FAIL ${f}`);
      for (const e of validate.errors) console.error(`  ${e.instancePath || "/"} ${e.message}`);
    } else docs.push({ f, d });
  }
}

// Cross-reference checks
const ids = new Map();
for (const { f, d } of docs) {
  if (d.kind === "overlay") continue;
  const key = d.id;
  if (ids.has(key)) { bad++; console.error(`DUPLICATE id ${key}: ${f} and ${ids.get(key)}`); }
  ids.set(key, f);
}
const concepts = new Map(docs.filter(x => x.d.kind === "concept").map(x => [x.d.id, x.d]));
for (const [id, c] of concepts) {
  for (const b of c.buildsOn ?? []) if (!concepts.has(b)) { bad++; console.error(`UNKNOWN buildsOn ${b} in concept ${id}`); }
}
// buildsOn cycle check
const state = new Map();
function visit(id, path) {
  if (state.get(id) === 2) return;
  if (state.get(id) === 1) { bad++; console.error(`CYCLE in buildsOn: ${[...path, id].join(" -> ")}`); return; }
  state.set(id, 1);
  for (const b of concepts.get(id)?.buildsOn ?? []) if (concepts.has(b)) visit(b, [...path, id]);
  state.set(id, 2);
}
for (const id of concepts.keys()) visit(id, []);
for (const { f, d } of docs) {
  if (d.kind === "track") {
    for (const t of d.tiers) for (const s of t.steps) if (!ids.has(s)) { bad++; console.error(`UNKNOWN step ${s} in track ${d.id}`); }
  }
  if (d.kind === "lesson") for (const c of d.concepts) if (!concepts.has(c)) { bad++; console.error(`UNKNOWN concept ${c} in lesson ${d.id}`); }
  if (d.kind === "quest") for (const o of d.opensUp ?? []) if (!ids.has(o)) { bad++; console.error(`UNKNOWN opensUp ${o} in quest ${d.id}`); }
  if (d.mode === "knockout") {   // the wrong answers of the battle are other bosses of the same review
    if (!d.decoys) { bad++; console.error(`boss ${d.id} has no decoys`); }
    for (const o of d.decoys ?? []) { const e = docs.find(x => x.d.id === o)?.d; if (!e || e.mode !== "knockout" || e.setrEvent !== d.setrEvent || e.region !== d.region || o === d.id) { bad++; console.error(`BAD decoy ${o} in boss ${d.id}`); } }
  }
  // classification guard: nothing under content/ or reference/ may be overlay-only
  if (d.meta?.classification === "overlay-only" && !f.startsWith("mock-data")) { bad++; console.error(`overlay-only document outside mock-data: ${f}`); }
}
// Vendored PKM SETR event ids
const pkmEvents = new Set(JSON.parse(readFileSync("data-schema/vendored/pkm/setr-events.json", "utf8")).events.map(e => e.id));
for (const { d } of docs) {
  if (d.kind === "setr-event" && !pkmEvents.has(d.id)) { bad++; console.error(`setr-event ${d.id} is not in the vendored PKM setr-events.json`); }
  for (const e of d.setrEvents ?? []) if (!pkmEvents.has(e)) { bad++; console.error(`unknown PKM SETR event ${e} in ${d.id}`); }
  if (d.kind === "exercise" && d.setrEvent && !pkmEvents.has(d.setrEvent)) { bad++; console.error(`unknown PKM SETR event ${d.setrEvent} in exercise ${d.id}`); }
}

// The program map names courses, lessons, reviews and roles that exist, and leaves out no course and no role
const roles = JSON.parse(readFileSync("data-schema/vendored/se-workbench/series.json", "utf8")).personas.map(p => p.id);
for (const { d } of docs.filter(x => x.d.kind === "program")) {
  const kind = id => docs.find(x => x.d.id === id)?.d.kind, bad1 = m => { bad++; console.error(`${d.id}: ${m}`); }, tracks = docs.filter(x => x.d.kind === "track").map(x => x.d.id), rest = tracks.filter(t => t !== d.start).sort();
  for (const [what, list] of [["order", d.order], ["basics", Object.keys(d.basics)], ["stages and always", [...new Set([...d.stages.flatMap(s => s.courses), ...d.always.courses])]]]) if (JSON.stringify([...list].sort()) !== JSON.stringify(rest)) bad1(`${what} must name every course except ${d.start}, once`);
  for (const [t, list] of Object.entries(d.basics)) for (const l of list) if (kind(l) !== "lesson" || !docs.find(x => x.d.id === t)?.d.tiers.some(x => x.steps.includes(l))) bad1(`${l} is not a lesson of ${t}`);
  if (JSON.stringify([...d.stages.flatMap(s => s.reviews)].sort()) !== JSON.stringify([...pkmEvents].sort())) bad1("the stages must hold every review once");
  if (JSON.stringify(d.paths.map(p => p.id).sort()) !== JSON.stringify([...roles].sort())) bad1("one path for each role");
  for (const p of d.paths) for (const t of p.full) if (!rest.includes(t)) bad1(`path ${p.id}: unknown course ${t}`);
}

// Every lesson has a skill, and the list names no lesson, skill or group that does not exist
for (const { d } of docs.filter(x => x.d.kind === "competencies")) {
  const say = m => { bad++; console.error(`${d.id}: ${m}`); }, known = new Set(d.competencies.map(c => c.id)), lessons = docs.filter(x => x.d.kind === "lesson").map(x => x.d.id);
  if (known.size !== d.competencies.length) say("a skill is listed twice");
  for (const c of d.competencies) if (!d.groups.some(g => g.id === c.group)) say(`${c.id}: unknown group ${c.group}`);
  for (const l of lessons) if (!d.lessons[l]) say(`lesson ${l} has no skill: add it to "lessons"`);
  for (const [l, tags] of Object.entries(d.lessons)) { if (!lessons.includes(l)) say(`unknown lesson ${l}`); for (const t of tags) if (!known.has(t)) say(`${l}: unknown skill ${t}`); }
  for (const l of d.loose) if (!d.lessons[l]) say(`loose names an unknown lesson ${l}`);
}

// Things the JSON Schema cannot say
const tabs = JSON.parse(readFileSync("data-schema/workbench-tabs.json", "utf8")).tabs;
const problem = (d, m) => { bad++; console.error(`${d.id}: ${m}`); };
for (const { d } of docs) {
  if (d.work) {   // a chapter's tasks name tabs and roles that exist, and every role has a task
    if (d.work.tab && !(d.work.tab in tabs)) problem(d, `unknown Workbench tab ${d.work.tab}`);
    if (d.work.check && !d.work.tab) problem(d, "a check needs a Workbench tab");
    if (d.work.roles && JSON.stringify(d.work.roles.map(r => r.role).sort()) !== JSON.stringify([...roles].sort())) problem(d, "one task for each role");
  }
  for (const a of [d.arena, d.capstone?.arena]) if (a?.app === "se-workbench" && !(a.route in tabs)) problem(d, `unknown Workbench tab ${a.route}`);
  for (const s of Array.isArray(d.steps) ? d.steps : []) if (s.ref && !ids.has(s.ref)) problem(d, `step points to unknown id ${s.ref}`);
  for (const q of d.check?.questions ?? []) if (q.answer.some(a => a >= q.choices.length)) problem(d, `question ${q.id} has an answer that is not a choice`);
  for (const it of d.items ?? []) for (const c of d.criteria ?? []) {
    if (!(c.options ?? ["Pass", "Fail"]).includes(it.expert[c.id])) problem(d, `item ${it.id} has no valid expert rating for ${c.id}`);
  }
}

// Append-only slot registry (content/_slots.json): a stable index per content id, used to keep saved
// progress small enough for SCORM 1.2 suspend_data. Ids are only ever appended, never reordered or reused.
const slotsPath = "content/_slots.json";
const slots = existsSync(slotsPath) ? JSON.parse(readFileSync(slotsPath, "utf8")) : [];
if (new Set(slots).size !== slots.length) { bad++; console.error("duplicate id in content/_slots.json"); }
const trackable = docs.filter(x => ["concept", "lesson", "quest", "exercise", "track"].includes(x.d.kind)).map(x => x.d.id);
const missing = trackable.filter(id => !slots.includes(id));
if (missing.length) {
  if (process.argv.includes("--update-slots")) {
    writeFileSync(slotsPath, JSON.stringify([...slots, ...missing], null, 2) + "\n");
    console.log(`appended ${missing.length} slot(s): ${missing.join(", ")}`);
  } else { bad++; console.error(`ids missing from ${slotsPath} (run: node tools/validate-content.mjs --update-slots): ${missing.join(", ")}`); }
}

console.log(bad ? `${bad} problem(s)` : `OK: ${docs.length} documents valid`);
process.exit(bad ? 1 : 0);
