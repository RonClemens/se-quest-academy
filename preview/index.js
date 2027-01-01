// The preview's start page: the packages the site built, and the visitor's own files.
import { $, esc, ensureWorker, pkgKey, listUploads, addUpload, removeUpload } from "./common.js";

const link = (page, key, title, label) => `<a class="btn" href="${page}?src=${encodeURIComponent(key)}&amp;title=${encodeURIComponent(title)}">${esc(label)}</a>`;
function savedNote(key) {
  try {
    for (const v of ["1.2", "2004"]) {
      const s = JSON.parse(localStorage.getItem(`seqa-preview:scorm-${v}:${key}`) ?? "null");
      if (s) return `Saved here: attempt ${s.attempt}, ${s.exit === "suspend" ? "can resume" : "ended"}`;
    }
    if (localStorage.getItem(`seqa-preview:h5p:${key}`)) return "Saved here: answers in progress";
  } catch { /* ignore */ }
  return "";
}

function renderUploads() {
  const ups = listUploads();
  $("#uploads").innerHTML = ups.map(u => `<li><span><strong>${esc(u.title)}</strong><br><span class="muted">${esc(u.name)}, ${u.kind === "h5p" ? "H5P" : "SCORM"}</span></span>
    <span class="go">${link(u.kind === "h5p" ? "h5p.html" : "scorm.html", u.key, u.title, "Open")}<button type="button" class="quiet" data-remove="${esc(u.key)}">Remove</button></span></li>`).join("");
}

async function main() {
  const worker = ensureWorker().catch(() => false);
  let cat;
  try { cat = await (await fetch("catalog.json", { cache: "no-cache" })).json(); }
  catch { $("#status").textContent = "The list of packages did not load. This page works from the published site, or after node tools/build-preview.mjs."; return; }
  if (!(await worker)) { $("#status").textContent = "This browser could not start the preview's helper (a service worker), so packages cannot play here. Try Chrome, Edge, Firefox or Safari, not in a private window."; }
  else $("#status").hidden = true;

  const byTrack = new Map();
  for (const p of cat.scorm) { const k = p.track ?? ""; if (!byTrack.has(k)) byTrack.set(k, { title: p.trackTitle, items: [] }); byTrack.get(k).items.push(p); }
  $("#scorm-list").innerHTML = [...byTrack.entries()].map(([track, g]) => {
    const name = track ? g.title : "Whole academy (every course in one package)";
    g.items.sort((a, b) => a.version.localeCompare(b.version));
    const notes = g.items.map(p => savedNote(pkgKey(p.file))).filter(Boolean)[0] ?? "";
    return `<li><span><strong>${esc(name)}</strong>${notes ? `<br><span class="muted">${esc(notes)}</span>` : ""}</span><span class="go">${g.items.map(p => link("scorm.html", pkgKey(p.file), p.title, "SCORM " + p.version)).join("")}</span></li>`;
  }).join("");
  $("#scorm").hidden = false;

  const h5pRow = f => `<li data-title="${esc(f.title.toLowerCase())}"><span>${esc(f.title)}${savedNote(pkgKey(f.file)) ? `<br><span class="muted">${esc(savedNote(pkgKey(f.file)))}</span>` : ""}</span><span class="go">${link("h5p.html", pkgKey(f.file), f.title, "Open")}</span></li>`;
  $("#h5p-courses").innerHTML = cat.h5p.courses.map(h5pRow).join("");
  $("#h5p-lessons").innerHTML = cat.h5p.lessons.map(h5pRow).join("");
  $("#lesson-count").textContent = cat.h5p.lessons.length;
  $("#find").addEventListener("input", e => { const q = e.target.value.trim().toLowerCase(); for (const li of $("#h5p-lessons").children) li.hidden = q && !li.dataset.title.includes(q); });
  $("#h5p").hidden = false;
  $("#built").textContent = `Built from ${cat.build} on ${cat.builtAt.slice(0, 10)}. Player: h5p-standalone ${cat.player.version}. H5P libraries: ${cat.libraries.map(l => `${l.machineName} ${l.version}`).join(", ")}.`;

  renderUploads();
  $("#pick").addEventListener("change", async e => {
    const f = e.target.files?.[0]; if (!f) return;
    $("#pick-msg").textContent = "Reading " + f.name + "...";
    try { const u = await addUpload(f); $("#pick-msg").textContent = `Ready: ${u.title}.`; renderUploads(); }
    catch (err) { $("#pick-msg").textContent = err.message; }
    e.target.value = "";
  });
  $("#uploads").addEventListener("click", async e => { const k = e.target.dataset?.remove; if (k) { await removeUpload(k); renderUploads(); } });
}
main();
