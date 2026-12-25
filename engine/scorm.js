// SCORM 1.2 and 2004 (4th ed.) storage backend. Progress is kept in cmi.suspend_data.
// Tried in a local Moodle 4.5 (both versions). Not tried on the target Moodle. See docs/ARCHITECTURE.md section 6.
const LIMITS = { "1.2": 4096, "2004": 64000 };

export function findApi(win, maxHops = 10) {
  const search = (w, name) => {
    let hops = 0;
    while (w && hops++ < maxHops) {
      try { if (w[name]) return w[name]; } catch { return null; }
      if (w.parent && w.parent !== w) w = w.parent; else break;
    }
    return null;
  };
  const v2004 = search(win, "API_1484_11") ?? (win.opener ? search(win.opener, "API_1484_11") : null);
  if (v2004) return { version: "2004", api: v2004 };
  const v12 = search(win, "API") ?? (win.opener ? search(win.opener, "API") : null);
  return v12 ? { version: "1.2", api: v12 } : null;
}

export function createScormStorage(win) {
  const found = findApi(win);
  if (!found) return null;
  const { version, api } = found;
  const is2004 = version === "2004";
  const call = {
    init: () => (is2004 ? api.Initialize("") : api.LMSInitialize("")),
    get: k => (is2004 ? api.GetValue(k) : api.LMSGetValue(k)),
    set: (k, v) => (is2004 ? api.SetValue(k, String(v)) : api.LMSSetValue(k, String(v))),
    commit: () => (is2004 ? api.Commit("") : api.LMSCommit("")),
    finish: () => (is2004 ? api.Terminate("") : api.LMSFinish(""))
  };
  const ok = r => r === true || r === "true";
  if (!ok(call.init())) return null;
  // Ask the LMS to resume this attempt next time. Without it, Moodle hands back an empty suspend_data for SCORM 2004.
  // Set now, not at close, so it also holds when the tab is closed abruptly.
  call.set(is2004 ? "cmi.exit" : "cmi.core.exit", "suspend");
  let closed = false;
  return {
    kind: "scorm-" + version,
    version,
    load() { const v = call.get("cmi.suspend_data"); return v ? v : null; },
    save(str) {
      if (closed || str.length > LIMITS[version]) return false;
      return ok(call.set("cmi.suspend_data", str)) && ok(call.commit());
    },
    /** summary: { completed: boolean, progress: 0..1, scorePct: 0..100|null } */
    report(summary) {
      if (closed) return false;
      const { completed, progress, scorePct } = summary;
      if (is2004) {
        call.set("cmi.completion_status", completed ? "completed" : "incomplete");
        call.set("cmi.progress_measure", Math.max(0, Math.min(1, progress)).toFixed(2));
        if (scorePct != null) { call.set("cmi.score.min", 0); call.set("cmi.score.max", 100); call.set("cmi.score.raw", Math.round(scorePct)); }
      } else {
        call.set("cmi.core.lesson_status", completed ? "completed" : "incomplete");
        if (scorePct != null) { call.set("cmi.core.score.min", 0); call.set("cmi.core.score.max", 100); call.set("cmi.core.score.raw", Math.round(scorePct)); }
      }
      return ok(call.commit());
    },
    close() { if (closed) return; closed = true; call.commit(); call.finish(); }
  };
}
