// Plays one .h5p file with the h5p-standalone player and H5P's own libraries, and shows the xAPI statements an H5P platform would record.
import { $, esc, ensureWorker, runUrl, forget, params } from "./common.js";
import { activeLook, applyLook } from "./look.js";

const { key, title } = params();
const stateKey = `seqa-preview:h5p:${key}`;
const answers = new Map();   // question id -> latest "answered" result
let completed = null, statements = 0, questions = 0, saveTimer = null;

const score = r => r?.score ? `${r.score.raw} of ${r.score.max}` : "";
function render() {
  const got = [...answers.values()], raw = got.reduce((a, r) => a + (r.score?.raw ?? 0), 0), max = got.reduce((a, r) => a + (r.score?.max ?? 0), 0);
  // A course is a long page, so a line stays on screen with the count; the full report is at the bottom.
  $("#summary").hidden = false;
  $("#summary").innerHTML = `Answered ${got.length} of ${questions}${got.length ? `, score ${raw} of ${max}` : ""}${completed ? ", activity completed" : ""}. <a href="#report">Report</a>`;
  $("#report").innerHTML = `<h2>What the platform would record</h2>
    <table>
      <tr><th>Questions answered</th><td>${got.length} of ${questions}</td></tr>
      <tr><th>Score so far</th><td>${got.length ? `${raw} of ${max}` : '<span class="muted">none yet</span>'}</td></tr>
      <tr><th>Whole activity (the "completed" statement a platform grades)</th><td>${completed ? esc(`${score(completed.result)}${completed.result?.success === undefined ? "" : completed.result.success ? ", passed" : ", not passed"}`) : '<span class="muted">not sent yet: it comes when every question has been answered</span>'}</td></tr>
      <tr><th>xAPI statements sent</th><td>${statements}</td></tr>
    </table>
    ${got.length ? `<details><summary>Each answer</summary><ol class="calls">${[...answers.entries()].map(([id, r]) => `<li class="${r.success ? "" : "bad"}">${esc(r.name || id)}: ${esc(score(r))}${r.success ? "" : ", not right"}</li>`).join("")}</ol></details>` : ""}
    <p class="muted">Answers in progress are kept in this browser, as a platform that saves H5P state would. "Leave and come back" reloads the page to show that.</p>`;
}

function saveState() {
  const inst = window.H5P?.instances?.[0];
  if (!inst?.getCurrentState) return;
  try { const st = inst.getCurrentState(); if (st) localStorage.setItem(stateKey, JSON.stringify(st)); } catch { /* the content could not give its state */ }
}

async function main() {
  if (!key) { $("#status").textContent = "No file was named. Go back and pick one."; return; }
  if (title) { $("#title").textContent = title; document.title = title + ": H5P preview"; }
  if (!window.H5PStandalone) { $("#status").textContent = "The H5P player did not load."; return; }
  if (!(await ensureWorker())) { $("#status").textContent = "This browser could not start the preview's helper (a service worker), so the file cannot play here."; return; }
  forget(key);
  const res = await fetch(runUrl(key, "h5p.json"), { cache: "no-store" });
  if (!res.ok) { $("#status").textContent = "This file has no h5p.json at its top, or it is not here any more."; return; }
  const meta = await res.json();
  if (!title && meta.title) $("#title").textContent = meta.title;
  // A content-only file (as the packager writes) plays with the preview's libraries. A file that carries its own plays with those.
  const main = (meta.preloadedDependencies ?? []).find(d => d.machineName === meta.mainLibrary);
  const files = await (await fetch(runUrl(key, ".seqa-preview-files.json"), { cache: "no-store" })).json();
  const own = !!main && files.includes(`${main.machineName}-${main.majorVersion}.${main.minorVersion}/library.json`);
  try {
    const content = await (await fetch(runUrl(key, "content/content.json"), { cache: "no-store" })).json();
    questions = JSON.stringify(content).split('"H5P.MultiChoice ').length - 1;
  } catch { /* counted as 0 */ }

  const prev = localStorage.getItem(stateKey);
  const base = new URL(runUrl(key), location.href).pathname.replace(/\/$/, "");
  try {
    await new window.H5PStandalone.H5P($("#h5p-box"), {
      id: "preview", embedType: "div",
      h5pJsonPath: base, librariesPath: own ? base : new URL("h5p/libraries", location.href).pathname,
      frameJs: "h5p/player/frame.bundle.js", frameCss: "h5p/player/styles/h5p.css",
      icon: false, frame: false, fullScreen: false,
      xAPIObjectIRI: location.origin + location.pathname + "?src=" + encodeURIComponent(key),
      // H5P core reads saved state as contentUserData[subContentId][dataType], and hands it to the content only when saveFreq is set.
      // With no user and no ajax address, core never posts anything, so the page saves the state itself (saveState below).
      ...(prev ? { contentUserData: [{ state: prev }], saveFreq: 3600 } : { saveFreq: false })
    });
  } catch (e) {
    $("#status").textContent = "The H5P player could not start this file: " + (e?.message ?? e);
    return;
  }
  await showLook();
  $("#status").textContent = own ? "Playing with the libraries inside this file." : "Playing with the preview's H5P libraries."; 
  window.H5P.externalDispatcher.on("xAPI", ev => {
    const st = ev.data.statement, verb = st.verb?.id?.split("/").pop();
    statements++;
    const id = st.object?.id ?? "", name = st.object?.definition?.name?.["en-US"] ?? "";
    const isTop = !/subContentId=/.test(id) && !(st.context?.contextActivities?.parent?.length);
    if (verb === "answered" && !isTop) answers.set(id, { name: name.replace(/<[^>]*>/g, "").trim(), score: st.result?.score, success: st.result?.success });
    if (verb === "completed" && isTop) completed = st;
    render(); saveState();
  });
  $("#actions").hidden = false;
  $("#reload").addEventListener("click", () => { saveState(); location.reload(); });
  $("#reset").addEventListener("click", () => { if (!confirm("Forget the answers saved here and start again?")) return; clearInterval(saveTimer); localStorage.removeItem(stateKey); window.removeEventListener("pagehide", saveState); location.reload(); });
  window.addEventListener("pagehide", saveState);
  saveTimer = setInterval(saveState, 5000);
  render();
}
/** The look's platform CSS, after the H5P styles, with a switch to see the file as a platform without the CSS shows it. */
async function showLook() {
  let a;
  try { a = await activeLook(); } catch { $("#look-line").hidden = false; $("#look-line").textContent = "The look did not load, so this shows H5P's own styles."; return; }
  const el = applyLook(a.css);
  $("#look-line").hidden = false;
  $("#look-line").innerHTML = `Look: <strong>${esc(a.look.name)}</strong>${a.source === "yours" ? " (your template)" : ""}. <label><input id="look-on" type="checkbox" checked> With the platform CSS</label> <a href="./#look">Change</a>`;
  $("#look-on").addEventListener("change", e => { el.disabled = !e.target.checked; });
}
main();
