// The vendored lifecycle series (SE Workbench) and the crosswalk onto PKM ids stay consistent, and the generated
// "every role" lessons are up to date with them.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import * as L from "../data-schema/vendored/se-workbench/lifecycle.mjs";

const read = (p) => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const V = "data-schema/vendored/se-workbench/";
const series = read(V + "series.json"), model = read(V + "cdrl-model.json"), vendor = read(V + "VENDOR.json");
const X = read("data-schema/crosswalk/lifecycle-series.json"), pkm = read("data-schema/vendored/pkm/setr-events.json");

test("vendored files are unchanged since vendoring, and the series validates against its model", () => {
  for (const [f, h] of Object.entries(vendor.files)) assert.equal(crypto.createHash("sha256").update(fs.readFileSync(new URL(`../${V}${f}`, import.meta.url))).digest("hex"), h, f);
  assert.equal(series.format, L.SERIES_FORMAT);
  assert.deepEqual(L.validate(model, series), []);
  assert.equal(X.series.format, series.format); assert.equal(X.series.version, series.version);
});

test("crosswalk: every series gate maps to PKM SETR events that exist", () => {
  const ids = new Set(pkm.events.map((e) => e.id));
  assert.deepEqual(X.gates.map((g) => g.gate), series.gates.map((g) => g.id));
  for (const g of X.gates) { assert.ok(g.setrEvents.length, g.gate); for (const e of g.setrEvents) assert.ok(ids.has(e), `${g.gate} -> ${e}`); }
  const mapped = new Set([...X.gates.flatMap((g) => g.setrEvents), ...X.unmappedSetrEvents.map((e) => e.id)]);
  for (const e of pkm.events) assert.ok(mapped.has(e.id), `PKM event ${e.id} is neither mapped nor listed as unmapped`);
});

test("role lessons do not show PKM role names to learners", () => {
  for (const id of ["srr", "sfr", "ssr", "pdr", "cdr", "trr", "svr", "prr"]) assert.doesNotMatch(fs.readFileSync(new URL(`../content/lessons/${id}-every-role.json`, import.meta.url), "utf8").split('"meta"')[0], /PKM/);
});

test("crosswalk: every series persona maps to known PKM roles, and gaps are explicit", () => {
  assert.deepEqual(X.personas.map((p) => p.persona), series.personas.map((p) => p.id));
  for (const p of X.personas) {
    for (const r of p.roles) assert.ok(X.pkmRoles[r], `${p.persona} -> ${r}`);
    assert.equal(p.roles.length === 0, p.match === null, p.persona);
    if (p.match !== "exact") assert.ok(p.note, `${p.persona}: say why it is not exact`);
  }
});

test("generated role lessons are up to date", () => {
  const out = execFileSync("node", [new URL("../tools/role-lessons.mjs", import.meta.url).pathname, "--check"]).toString();
  assert.match(out, /up to date/);
});
