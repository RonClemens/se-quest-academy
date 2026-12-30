import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkWork, seconds, WORK_CHECKS } from "../engine/index.js";

const good = () => JSON.parse(readFileSync(new URL("./fixtures/pump-project.json", import.meta.url), "utf8"));
const todo = (d, c) => checkWork(d, c).rows.filter(r => !r.ok).map(r => r.text).join(" | ");
const find = (d, re) => d.requirements.find(r => re.test(r.statement));

test("a project made in the real Workbench passes every chapter", () => { for (const c of WORK_CHECKS) assert.equal(todo(good(), c), "", c); });
test("the starting point is not done, and every line says what to do", () => {
  const d = good(); d.requirements = d.requirements.filter(r => r.id === "pump-need"); d.logicalSubsystems = []; d.interfaces = []; d.verificationEvents = [];
  for (const c of WORK_CHECKS) { const r = checkWork(d, c); assert.equal(r.done, false); assert.ok(r.rows.every(x => !x.ok && x.text), c); }
});
test("wrong files are named, not guessed at", () => {
  assert.match(checkWork("{", "promise").error, /can't read/); assert.match(checkWork("[]", "promise").error, /not a data file/); assert.match(checkWork("null", "promise").error, /not a data file/);
  assert.match(checkWork({ requirements: [], logicalSubsystems: [] }, "promise").error, /different project/);
});
test("the promise: orphans, feel-good words, a stop with no number, and no planned check are found", () => {
  let d = good(); find(d, /400 kg/).parentRequirementId = null; assert.match(todo(d, "promise"), /5 of 6.*no parent.*400 kg/);
  d = good(); find(d, /400 kg/).statement = "The stand shall be easy to move."; assert.match(todo(d, "promise"), /feel-good word/);
  d = good(); find(d, /within 0.5/).typeDetails.performanceParameters = []; assert.match(todo(d, "promise"), /needs its number/);
  d = good(); d.verificationEvents = d.verificationEvents.slice(1); assert.match(todo(d, "promise"), /Plan a check/);
});
test("the jobs: a lonely group, a missing owner and a missing stop signal are found", () => {
  const d = good(); d.interfaces = d.interfaces.filter(i => !/stop/i.test(i.description)); assert.match(todo(d, "jobs"), /2 of 3.*Safety Stop.*Nobody has the stop signal/);
  const e = good(); e.interfaces[0].description = "The stop signal cuts the motor power."; assert.match(todo(e, "jobs"), /Name the owner of/);
});
test("the shares: the sum, the units and the owners", () => {
  const d = good(), s = find(d, /^The software shall send the stop signal within/); s.typeDetails.performanceParameters[0].targetValue = "0.15"; assert.match(todo(d, "shares"), /add up to 0.6 seconds/);
  s.typeDetails.performanceParameters[0] = { targetValue: "50", unit: "ms" }; assert.equal(todo(d, "shares"), "");
  s.ownerRoleId = null; assert.match(todo(d, "shares"), /owner for the software share/);
  assert.deepEqual([seconds("≤ 0.4", "seconds"), seconds("0.4 s", ""), seconds("5", "kg"), seconds("soon", "s"), seconds("0.5", "")], [0.4, 0.4, null, null, null]);
});
