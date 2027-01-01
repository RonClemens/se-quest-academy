// A stand-in LMS for previewing SCORM packages: the SCORM 1.2 API (window.API) and the SCORM 2004 4th edition API (window.API_1484_11),
// the core data model of each, with the spec's error codes and vocabularies. Only the API the package's manifest asks for is offered,
// as a real LMS does. Saved data lives in a store the page supplies (the preview uses localStorage), so leave-and-resume can be tried.
// Resume rules follow the specs (and Moodle): SCORM 1.2 keeps the data from session to session; SCORM 2004 resumes only after
// cmi.exit "suspend", and any other exit starts a new attempt next time. Not modelled: sequencing and navigation (adl.nav.* is accepted
// and logged), mastery scores, time limits. cmi.interactions, cmi.objectives and comments are kept as sent, without checks.

const ERR12 = { 0: "No error", 101: "General exception", 201: "Invalid argument error", 202: "Element cannot have children", 203: "Element not an array. Cannot have count.",
  301: "Not initialized", 401: "Not implemented error", 402: "Invalid set value, element is a keyword", 403: "Element is read only", 404: "Element is write only", 405: "Incorrect Data Type" };
const ERR2004 = { 0: "No Error", 101: "General Exception", 102: "General Initialization Failure", 103: "Already Initialized", 104: "Content Instance Terminated",
  111: "General Termination Failure", 112: "Termination Before Initialization", 113: "Termination After Termination", 122: "Retrieve Data Before Initialization",
  123: "Retrieve Data After Termination", 132: "Store Data Before Initialization", 133: "Store Data After Termination", 142: "Commit Before Initialization",
  143: "Commit After Termination", 201: "General Argument Error", 301: "General Get Failure", 351: "General Set Failure", 391: "General Commit Failure",
  401: "Undefined Data Model Element", 402: "Unimplemented Data Model Element", 403: "Data Model Element Value Not Initialized", 404: "Data Model Element Is Read Only",
  405: "Data Model Element Is Write Only", 406: "Data Model Element Type Mismatch", 407: "Data Model Element Value Out Of Range", 408: "Data Model Dependency Not Established" };

const LEARNER = { id: "preview-learner", name12: "Learner, Preview", name2004: "Preview Learner" };
const real = /^-?\d+(\.\d+)?$/;
const vocab = (...words) => v => words.includes(v);
const maxLen = n => v => v.length <= n;
// Limits the package is told about in the spec. Values over them are kept, with a warning, because Moodle keeps them too.
export const SPM = { "1.2": { "cmi.suspend_data": 4096, "cmi.core.lesson_location": 255 }, "2004": { "cmi.suspend_data": 64000, "cmi.location": 1000 } };

/** Seconds in a SCORM 1.2 CMITimespan (HHHH:MM:SS.SS) or a SCORM 2004 timeinterval (ISO 8601 duration). NaN if neither. */
export function parseDuration(s) {
  let m = /^(\d{2,4}):(\d{2}):(\d{2}(?:\.\d{1,2})?)$/.exec(s);
  if (m) return +m[1] * 3600 + +m[2] * 60 + +m[3];
  m = /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d{1,2})?)S)?)?$/.exec(s);
  if (!m || s === "P" || s.endsWith("T")) return NaN;
  return ((+(m[1] ?? 0) * 365 + +(m[2] ?? 0) * 30 + +(m[3] ?? 0)) * 24 + +(m[4] ?? 0)) * 3600 + +(m[5] ?? 0) * 60 + +(m[6] ?? 0);
}
export function formatDuration(sec, version) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.round((sec % 60) * 100) / 100;
  if (version === "1.2") return `${String(h).padStart(4, "0")}:${String(m).padStart(2, "0")}:${String(Math.floor(s)).padStart(2, "0")}${s % 1 ? (s % 1).toFixed(2).slice(1) : ""}`;
  return `PT${h}H${m}M${s}S`;
}

// Each element: access r/w/rw, check (for writes), error code for a bad value, and where the value comes from.
function model(version) {
  if (version === "1.2") {
    const dec100 = v => v === "" || (real.test(v) && +v >= 0 && +v <= 100);
    return {
      "cmi.core._children": { a: "r", v: () => "student_id,student_name,lesson_location,credit,lesson_status,entry,score,total_time,lesson_mode,exit,session_time" },
      "cmi.core.student_id": { a: "r", v: () => LEARNER.id },
      "cmi.core.student_name": { a: "r", v: () => LEARNER.name12 },
      "cmi.core.lesson_location": { a: "rw", ok: () => true },
      "cmi.core.credit": { a: "r", v: () => "credit" },
      "cmi.core.lesson_status": { a: "rw", ok: vocab("passed", "completed", "failed", "incomplete", "browsed", "not attempted") },
      "cmi.core.entry": { a: "r", v: s => s.entry },
      "cmi.core.score._children": { a: "r", v: () => "raw,min,max" },
      "cmi.core.score.raw": { a: "rw", ok: dec100 }, "cmi.core.score.min": { a: "rw", ok: dec100 }, "cmi.core.score.max": { a: "rw", ok: dec100 },
      "cmi.core.total_time": { a: "r", v: s => formatDuration(s.saved.totalSeconds ?? 0, "1.2") },
      "cmi.core.lesson_mode": { a: "r", v: () => "normal" },
      "cmi.core.exit": { a: "w", ok: vocab("time-out", "suspend", "logout", "") },
      "cmi.core.session_time": { a: "w", ok: v => /^\d{2,4}:\d{2}:\d{2}(\.\d{1,2})?$/.test(v) },
      "cmi.suspend_data": { a: "rw", ok: () => true },
      "cmi.launch_data": { a: "r", v: () => "" },
      "cmi.comments": { a: "rw", ok: () => true },
      "cmi.comments_from_lms": { a: "r", v: () => "" },
      "cmi.student_data._children": { a: "r", v: () => "mastery_score,max_time_allowed,time_limit_action" },
      "cmi.student_data.mastery_score": { a: "r", v: () => "" },
      "cmi.student_data.max_time_allowed": { a: "r", v: () => "" },
      "cmi.student_data.time_limit_action": { a: "r", v: () => "continue,no message" }
    };
  }
  const realIn = (lo, hi) => v => real.test(v) && (lo == null || +v >= lo) && (hi == null || +v <= hi);
  return {
    "cmi._version": { a: "r", v: () => "1.0" },
    "cmi.learner_id": { a: "r", v: () => LEARNER.id },
    "cmi.learner_name": { a: "r", v: () => LEARNER.name2004 },
    "cmi.location": { a: "rw", ok: () => true },
    "cmi.completion_status": { a: "rw", ok: vocab("completed", "incomplete", "not attempted", "unknown"), init: "unknown" },
    "cmi.success_status": { a: "rw", ok: vocab("passed", "failed", "unknown"), init: "unknown" },
    "cmi.entry": { a: "r", v: s => s.entry },
    "cmi.exit": { a: "w", ok: vocab("time-out", "suspend", "logout", "normal", "") },
    "cmi.session_time": { a: "w", ok: v => !Number.isNaN(parseDuration(v)) && v.startsWith("P") },
    "cmi.total_time": { a: "r", v: s => formatDuration(s.saved.totalSeconds ?? 0, "2004") },
    "cmi.mode": { a: "r", v: () => "normal" },
    "cmi.credit": { a: "r", v: () => "credit" },
    "cmi.launch_data": { a: "r", v: () => "" },
    "cmi.progress_measure": { a: "rw", ok: real.test.bind(real), range: realIn(0, 1) },
    "cmi.score._children": { a: "r", v: () => "scaled,raw,min,max" },
    "cmi.score.scaled": { a: "rw", ok: real.test.bind(real), range: realIn(-1, 1) },
    "cmi.score.raw": { a: "rw", ok: real.test.bind(real) }, "cmi.score.min": { a: "rw", ok: real.test.bind(real) }, "cmi.score.max": { a: "rw", ok: real.test.bind(real) },
    "cmi.suspend_data": { a: "rw", ok: () => true },
    "cmi.completion_threshold": { a: "r", v: () => "" },
    "cmi.scaled_passing_score": { a: "r", v: () => "" },
    "cmi.max_time_allowed": { a: "r", v: () => "" },
    "cmi.time_limit_action": { a: "r", v: () => "continue,no message" }
  };
}
// Kept as sent, without checks, so a package that uses them does not see errors it would not see in Moodle.
const LOOSE = { "1.2": /^cmi\.(objectives|interactions|student_preference)\./, "2004": /^(cmi\.(objectives|interactions|learner_preference|comments_from_learner|comments_from_lms)\.|adl\.)/ };

/**
 * Starts one session of a package, as an LMS does when a learner launches it.
 * store: { load(): saved|null, save(saved) }. onChange(session) is called after every API call.
 * Returns { api, version, snapshot(), leave() }. Put api on the page as window.API (1.2) or window.API_1484_11 (2004).
 */
export function launch({ version, store, onChange = () => {}, now = () => Date.now() }) {
  if (version !== "1.2" && version !== "2004") throw new Error(`SCORM version must be 1.2 or 2004, not ${version}`);
  const is12 = version === "1.2", DM = model(version), ERR = is12 ? ERR12 : ERR2004;
  const prev = store.load();
  const resume = prev && prev.exit === "suspend";
  // SCORM 2004: anything but a suspend ends the attempt, so the next launch is a new one with fresh data.
  const fresh = !prev || (!is12 && !resume);
  const saved = fresh ? { attempt: (prev?.attempt ?? 0) + 1, data: {}, exit: "", totalSeconds: 0, sessions: 0 } : { ...prev, data: { ...prev.data } };
  const s = {
    state: "not started", entry: prev ? (resume ? "resume" : (is12 && !fresh ? "" : "ab-initio")) : "ab-initio",
    saved, working: { ...saved.data }, exit: null, sessionTime: null, lastError: 0, log: [], warnings: [], dirty: false, started: null
  };
  const statusKey = is12 ? "cmi.core.lesson_status" : "cmi.completion_status";
  if (s.working[statusKey] === undefined) s.working[statusKey] = is12 ? "not attempted" : "unknown";
  if (!is12 && s.working["cmi.success_status"] === undefined) s.working["cmi.success_status"] = "unknown";

  const err = (code, ret) => { s.lastError = code; return ret; };
  const record = (call, args, result) => {
    s.log.push({ t: now(), call, args, result: String(result), error: s.lastError });
    if (s.log.length > 500) s.log.splice(0, s.log.length - 500);
    onChange(api);
    return result;
  };
  const persist = () => { s.saved.data = { ...s.working }; if (s.exit !== null) s.saved.exit = s.exit; store.save(s.saved); s.dirty = false; };
  const warn = w => { if (!s.warnings.includes(w)) s.warnings.push(w); };
  const T = "true", F = "false";

  function stateError(kind) {   // the error for a call made at the wrong time, or 0
    if (is12) return s.state === "running" ? 0 : 301;
    const before = { get: 122, set: 132, commit: 142, finish: 112 }, after = { get: 123, set: 133, commit: 143, finish: 113 };
    return s.state === "not started" ? before[kind] : s.state === "finished" ? after[kind] : 0;
  }
  function initialize(arg) {
    if (arg !== "") return err(201, F);
    if (s.state === "running") return err(is12 ? 101 : 103, F);
    if (s.state === "finished") return err(is12 ? 101 : 104, F);
    s.state = "running"; s.started = now();
    return err(0, T);
  }
  function getValue(k) {
    const e = stateError("get"); if (e) return err(e, "");
    k = String(k);
    if (k === "") return err(is12 ? 201 : 301, "");
    const count = /^(.*)\._count$/.exec(k);
    if (count && LOOSE[version].test(count[1] + ".")) {
      const ns = count[1] + ".";
      const n = new Set(Object.keys(s.working).filter(x => x.startsWith(ns)).map(x => x.slice(ns.length).split(".")[0])).size;
      return err(0, String(n));
    }
    if (LOOSE[version].test(k)) return s.working[k] === undefined ? err(is12 ? 0 : 403, "") : err(0, s.working[k]);
    const d = DM[k];
    if (!d) return err(is12 ? (/\._children$|\._count$/.test(k) ? 202 : 401) : 401, "");
    if (d.a === "w") return err(is12 ? 404 : 405, "");
    if (d.v) return err(0, String(d.v(s)));
    if (s.working[k] === undefined) return err(is12 ? 0 : 403, "");
    return err(0, s.working[k]);
  }
  function setValue(k, v) {
    const e = stateError("set"); if (e) return err(e, F);
    k = String(k); v = String(v);
    if (k === "") return err(is12 ? 201 : 351, F);
    if (LOOSE[version].test(k)) { s.working[k] = v; s.dirty = true; return err(0, T); }
    const d = DM[k];
    if (!d) return err(is12 ? (/\._children$|\._count$/.test(k) ? 402 : 401) : 401, F);
    if (d.a === "r") return err(is12 ? 403 : 404, F);
    if (!d.ok(v)) return err(is12 ? 405 : 406, F);
    if (d.range && !d.range(v)) return err(is12 ? 405 : 407, F);
    const limit = SPM[version][k];
    if (limit && v.length > limit) warn(`${k} is ${v.length} characters, over the ${limit} the SCORM ${version} spec promises. Moodle keeps it; some LMSs cut it.`);
    if (k.endsWith(".exit")) s.exit = v;
    else if (k.endsWith("session_time")) s.sessionTime = v;
    else s.working[k] = v;
    s.dirty = true;
    return err(0, T);
  }
  function commit(arg) {
    const e = stateError("commit"); if (e) return err(e, F);
    if (arg !== "") return err(201, F);
    persist();
    return err(0, T);
  }
  function finish(arg) {
    const e = stateError("finish"); if (e) return err(e, F);
    if (arg !== "") return err(201, F);
    const sec = s.sessionTime ? parseDuration(s.sessionTime) : (now() - s.started) / 1000;
    s.saved.totalSeconds = (s.saved.totalSeconds ?? 0) + (Number.isFinite(sec) ? sec : 0);
    s.saved.sessions = (s.saved.sessions ?? 0) + 1;
    if (s.exit === null) s.exit = "";
    persist();
    s.state = "finished";
    return err(0, T);
  }
  const errorString = c => ERR[Number(c)] ?? "";
  const wrap = (name, fn) => (...a) => record(name, a, fn(...a.map(x => x === undefined ? "" : x)));
  const api = is12
    ? { LMSInitialize: wrap("LMSInitialize", initialize), LMSFinish: wrap("LMSFinish", finish), LMSGetValue: wrap("LMSGetValue", getValue), LMSSetValue: wrap("LMSSetValue", setValue),
        LMSCommit: wrap("LMSCommit", commit), LMSGetLastError: () => String(s.lastError), LMSGetErrorString: errorString, LMSGetDiagnostic: c => errorString(c === "" ? s.lastError : c) }
    : { Initialize: wrap("Initialize", initialize), Terminate: wrap("Terminate", finish), GetValue: wrap("GetValue", getValue), SetValue: wrap("SetValue", setValue),
        Commit: wrap("Commit", commit), GetLastError: () => String(s.lastError), GetErrorString: errorString, GetDiagnostic: c => errorString(c === "" ? s.lastError : c) };

  return {
    api, version,
    /** The package left (its page closed) without finishing: what it committed stays, what it did not is lost, as in an LMS. */
    leave() {
      if (s.state === "running") {
        warn(is12 ? "The package closed without calling LMSFinish. An LMS keeps only what was committed." : "The package closed without calling Terminate. An LMS keeps only what was committed.");
        if (s.dirty) warn("Changes made after the last commit were lost.");
        s.state = "left"; onChange(api);
      }
    },
    snapshot() {
      const w = s.working, g = k => w[k];
      const fields = is12
        ? { "Status (cmi.core.lesson_status)": g("cmi.core.lesson_status"), "Score (cmi.core.score.raw)": g("cmi.core.score.raw"), "Score min / max": [g("cmi.core.score.min"), g("cmi.core.score.max")].map(x => x ?? "").join(" / "),
            "Location (cmi.core.lesson_location)": g("cmi.core.lesson_location"), "Exit (cmi.core.exit)": s.exit ?? s.saved.exit, "Session time": s.sessionTime, "Total time": formatDuration(s.saved.totalSeconds ?? 0, "1.2") }
        : { "Completion (cmi.completion_status)": g("cmi.completion_status"), "Success (cmi.success_status)": g("cmi.success_status"), "Progress (cmi.progress_measure)": g("cmi.progress_measure"),
            "Score (cmi.score.raw)": g("cmi.score.raw"), "Score min / max": [g("cmi.score.min"), g("cmi.score.max")].map(x => x ?? "").join(" / "), "Scaled score": g("cmi.score.scaled"),
            "Location (cmi.location)": g("cmi.location"), "Exit (cmi.exit)": s.exit ?? s.saved.exit, "Session time": s.sessionTime, "Total time": formatDuration(s.saved.totalSeconds ?? 0, "2004") };
      return { version, state: s.state, entry: s.entry, attempt: s.saved.attempt, sessions: s.saved.sessions ?? 0, fields, suspendData: w["cmi.suspend_data"] ?? "",
        committed: { ...s.saved.data }, dirty: s.dirty, warnings: [...s.warnings], log: s.log.slice() };
    }
  };
}
