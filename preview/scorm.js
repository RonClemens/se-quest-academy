// Plays one SCORM package in a frame, with the stand-in LMS (lms.js) on this page where the package looks for it.
import { $, esc, ensureWorker, runUrl, forget, params } from "./common.js";
import { launch } from "./lms.js";
import { scormManifest } from "./zipread.js";

const { key, title } = params();
let session = null, version = null, launchPath = null;
const storeKey = () => `seqa-preview:scorm-${version}:${key}`;
const store = { load: () => { try { return JSON.parse(localStorage.getItem(storeKey())); } catch { return null; } }, save: s => localStorage.setItem(storeKey(), JSON.stringify(s)) };

const STATE = { "not started": "Waiting for the package to call Initialize.", running: "Running.", finished: "Finished: the package closed its session properly.", left: "Closed without finishing." };
function render() {
  if (!session) return;
  const s = session.snapshot(), fmt = v => v === undefined || v === null || v === "" ? '<span class="muted">not set</span>' : esc(v);
  const call = l => `<li class="${l.error ? "bad" : ""}"><code>${esc(l.call)}(${l.args.map(a => JSON.stringify(String(a)).slice(0, 80)).join(", ")})</code> → <code>${esc(l.result.slice(0, 60))}</code>${l.error ? ` <span>error ${l.error}: ${esc(session.api[version === "1.2" ? "LMSGetErrorString" : "GetErrorString"](String(l.error)))}</span>` : ""}</li>`;
  $("#report").innerHTML = `<h2>What the package reports</h2>
    <p><strong>SCORM ${esc(s.version)}.</strong> ${esc(STATE[s.state])} Attempt ${s.attempt}, session ${s.sessions + (s.state === "finished" || s.state === "left" ? 0 : 1)}, entry <code>${esc(s.entry)}</code>.</p>
    ${s.warnings.map(w => `<p class="warn">${esc(w)}</p>`).join("")}
    <table>${Object.entries(s.fields).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${fmt(v)}</td></tr>`).join("")}
      <tr><th>Saved progress (cmi.suspend_data)</th><td>${s.suspendData ? `${s.suspendData.length.toLocaleString()} characters${s.dirty ? ", not committed yet" : ""}` : fmt("")}</td></tr></table>
    ${s.suspendData ? `<details><summary>Show the saved progress</summary><pre>${esc(s.suspendData)}</pre></details>` : ""}
    <details><summary>API calls (${s.log.length}${s.log.some(l => l.error) ? `, ${s.log.filter(l => l.error).length} with errors` : ""})</summary><ol reversed class="calls">${s.log.slice(-200).reverse().map(call).join("")}</ol></details>
    <p class="muted">${version === "2004" ? "SCORM 2004 resumes only after cmi.exit is \"suspend\"; any other exit starts a new attempt next time." : "SCORM 1.2 keeps the data from session to session; the entry is \"resume\" after cmi.core.exit \"suspend\"."} Moodle follows the same rules.</p>`;
}

function start() {
  delete window.API; delete window.API_1484_11;
  session = launch({ version, store, onChange: () => queueMicrotask(render) });
  window[version === "1.2" ? "API" : "API_1484_11"] = session.api;
  $("#sco").src = runUrl(key, launchPath.split("/").map(encodeURIComponent).join("/"));
  $("#sco").hidden = false; $("#leave").hidden = false; $("#resume").hidden = true;
  render();
}
function leave() {
  $("#sco").addEventListener("load", () => { session.leave(); render(); }, { once: true });
  $("#sco").src = "about:blank"; $("#sco").hidden = true;
  $("#leave").hidden = true; $("#resume").hidden = false;
  $("#resume").textContent = store.load()?.exit === "suspend" ? "Resume" : "Launch again";
}

async function main() {
  if (!key) { $("#status").textContent = "No package was named. Go back and pick one."; return; }
  if (title) { $("#title").textContent = title; document.title = title + ": SCORM preview"; }
  if (!(await ensureWorker())) { $("#status").textContent = "This browser could not start the preview's helper (a service worker), so the package cannot play here."; return; }
  forget(key);
  const res = await fetch(runUrl(key, "imsmanifest.xml"), { cache: "no-store" });
  if (!res.ok) { $("#status").textContent = res.status === 404 ? "This package has no imsmanifest.xml at its top, or it is not here any more." : "The package did not load."; return; }
  const m = scormManifest(await res.text());
  if (!m.version) { $("#status").textContent = `The manifest names schema version "${m.schemaversion}", not SCORM 1.2 or 2004.`; return; }
  if (!m.launch) { $("#status").textContent = "The manifest names no launch page (no SCO resource with an href)."; return; }
  version = m.version; launchPath = m.launch;
  if (!title && m.title) { $("#title").textContent = m.title; document.title = m.title + ": SCORM preview"; }
  $("#status").hidden = true; $("#actions").hidden = false;
  $("#leave").addEventListener("click", leave);
  $("#resume").addEventListener("click", start);
  $("#reset").addEventListener("click", () => {
    if (!confirm("Forget what this package saved here and start a new attempt?")) return;
    // Close the package first: it saves as it closes, and that must not land after the reset.
    const wipe = () => { session?.leave(); localStorage.removeItem(storeKey()); start(); };
    if ($("#sco").hidden) wipe(); else { $("#sco").addEventListener("load", wipe, { once: true }); $("#sco").src = "about:blank"; }
  });
  start();
}
main();
