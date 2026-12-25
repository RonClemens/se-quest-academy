import test from "node:test";
import assert from "node:assert/strict";
import { createScormStorage, findApi } from "../engine/scorm.js";

function mock12() {
  const data = {}, log = [];
  const api = {
    LMSInitialize: () => "true", LMSFinish: () => { log.push("finish"); return "true"; },
    LMSGetValue: k => data[k] ?? "", LMSSetValue: (k, v) => { data[k] = v; return "true"; },
    LMSCommit: () => { log.push("commit"); return "true"; }
  };
  return { api, data, log };
}
// Like a real LMS: unless cmi.exit is "suspend", the next launch starts with empty data.
function mock2004() {
  const data = {}, log = [];
  const api = {
    Initialize: () => "true",
    Terminate: () => { log.push("terminate"); if (data["cmi.exit"] !== "suspend") for (const k of Object.keys(data)) delete data[k]; delete data["cmi.exit"]; return "true"; },
    GetValue: k => data[k] ?? "", SetValue: (k, v) => { data[k] = v; return "true"; }, Commit: () => "true"
  };
  return { api, data, log };
}

test("finds the API in a parent frame (1.2) and prefers 2004 when both exist", () => {
  const m = mock12();
  const top = { API: m.api }; const child = { parent: top };
  assert.equal(findApi(child).version, "1.2");
  const m2 = mock2004();
  top.API_1484_11 = m2.api;
  assert.equal(findApi(child).version, "2004");
  assert.equal(findApi({}), null);
});

test("SCORM 1.2: save and load suspend_data, report status and score, close once", () => {
  const m = mock12();
  const st = createScormStorage({ API: m.api });
  assert.equal(st.kind, "scorm-1.2");
  assert.equal(st.save('{"v":1}'), true);
  assert.equal(st.load(), '{"v":1}');
  st.report({ completed: false, progress: 0.4, scorePct: 62.4 });
  assert.equal(m.data["cmi.core.lesson_status"], "incomplete");
  assert.equal(m.data["cmi.core.score.raw"], "62");
  st.report({ completed: true, progress: 1, scorePct: null });
  assert.equal(m.data["cmi.core.lesson_status"], "completed");
  st.close(); st.close();
  assert.equal(m.log.filter(x => x === "finish").length, 1);
  assert.equal(st.save("x"), false, "no writes after close");
});

test("SCORM 1.2 refuses data over 4096 characters instead of truncating", () => {
  const st = createScormStorage({ API: mock12().api });
  assert.equal(st.save("x".repeat(4097)), false);
  assert.equal(st.save("x".repeat(4096)), true);
});

test("SCORM 2004: completion status and progress measure", () => {
  const m = mock2004();
  const st = createScormStorage({ API_1484_11: m.api });
  assert.equal(st.kind, "scorm-2004");
  st.report({ completed: true, progress: 1, scorePct: 90 });
  assert.equal(m.data["cmi.completion_status"], "completed");
  assert.equal(m.data["cmi.progress_measure"], "1.00");
  assert.equal(m.data["cmi.score.raw"], "90");
});

test("regression: progress survives leaving and coming back (SCORM 2004 needs cmi.exit = suspend)", () => {
  const m = mock2004();
  for (const text of ["first", "second"]) {
    const st = createScormStorage({ API_1484_11: m.api });
    if (text === "second") assert.equal(st.load(), "first");
    st.save(text); st.close();
  }
  assert.equal(createScormStorage({ API_1484_11: m.api }).load(), "second");
  const m12 = mock12(); createScormStorage({ API: m12.api });
  assert.equal(m12.data["cmi.core.exit"], "suspend");
});

test("no LMS: returns null so the app falls back to browser storage", () => {
  assert.equal(createScormStorage({}), null);
});
