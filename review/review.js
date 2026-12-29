// Guide / Test panel: learn a feature or test it, and review the course text, in the running app. Only in the review build (tools/build.mjs --review).
// Saves suggested edits and test results to the page's private store when it has one, else to this browser.
// Text is set with textContent only.
import { listFields, applyEdit, unitsOf, keyOf, fingerprint, hash, isGenerated, splitBlocks } from "./fields.js";
import { createDidLinks } from "../did-links.js";
import { pageKinds, blocker, pickStep, fits } from "./steps.js";

const B = window.SEQA_CONTENT, FOCUS = window.SEQA_REVIEW.focus, FEATURES = window.SEQA_REVIEW.features, BUILD = window.SEQA_REVIEW.build;
const didLinks = createDidLinks(B.cdrls.dids);
const docs = new Map(["concepts", "lessons", "quests", "exercises", "tracks", "setrReference"].flatMap(k => B[k]).map(d => [d.id, d]));
const base = new Map([...docs].map(([id, d]) => [id, JSON.stringify(d)]));
const baseDoc = id => JSON.parse(base.get(id));
const prints = new Map([...docs].map(([id, d]) => [id, fingerprint(d)]));
const $view = document.getElementById("view");

function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, ""); else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) e.append(...(kid.nodeType ? [kid] : didLinks.nodes(tag, String(kid))));
  return didLinks.settle(e);
}
const memo = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* this visit only */ } } };
const plain = s => s.replace(/\*\*/g, "");
const short = (s, n = 90) => { const t = plain(s).replace(/\s+/g, " "); return t.length > n ? t.slice(0, n - 1) + "…" : t; };

// ---------- store ----------
const data = { edits: {}, reviews: {}, features: {} };
const COLS = Object.keys(data);
let store = null, status = { text: "Connecting to the review store…", bad: false };
const setStatus = (text, bad = false) => { status = { text, bad }; drawStatus(); };
function localStore() {
  Object.assign(data, memo.get("seqa-review", {}));
  store = {
    local: true,
    async put(c, id, v) { data[c][id] = v; memo.set("seqa-review", data); changed(c); },
    async del(c, id) { delete data[c][id]; memo.set("seqa-review", data); changed(c); }
  };
  setStatus("Saved in this browser only. Use Copy all under Feedback to send them.", true);
  changed("edits");
}
async function connect() {
  if (typeof window.claude?.use !== "function") return localStore();
  const slow = setTimeout(() => setStatus("The review store is slow to answer. Wait before you type.", true), 10000);
  let db = null;
  try { db = await window.claude.use("db"); } catch { /* treated as absent */ }
  if (!db) { clearTimeout(slow); return localStore(); }
  const ready = {};
  for (const c of COLS) db.collection(c).onSnapshot(s => {
    data[c] = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
    if (!s.metadata.fromCache) ready[c] = true;
    if (COLS.every(k => ready[k]) && !store) {
      clearTimeout(slow);
      store = { put: (col, id, v) => db.doc(`${col}/${id}`).set(v), del: (col, id) => db.doc(`${col}/${id}`).delete() };
      setStatus("Changes save as you go."); follow();   // now the saved results are known
    }
    changed(c);
  }, () => { clearTimeout(slow); store = null; setStatus("Lost the review store. Copy your text, then reload the page.", true); });
}
const busy = new Set();
async function write(kind, c, id, v) {
  if (!store) { setStatus("Not saved. The review store is not ready.", true); return false; }
  const k = c + id; if (busy.has(k)) return false; busy.add(k);
  try { await store[kind](c, id, v); if (!store?.local) setStatus("Saved."); return true; }
  catch (e) { setStatus(`Not saved (${e?.code ?? "error"}). Your text is still here. Try again.`, true); return false; }
  finally { busy.delete(k); }
}
const editsOf = id => Object.entries(data.edits).map(([k, v]) => ({ key: k, ...v })).filter(e => !id || e.item === id).sort((a, b) => String(a.at).localeCompare(String(b.at)));

// ---------- show open edits in the app ----------
let ui = { mode: "dock", side: "guide", tab: "features", last: "features", feature: null, step: 0, w: 368, x: null, y: 60, preview: true, ...memo.get("seqa-review-panel", {}) };
const keepUi = () => memo.set("seqa-review-panel", ui);
let shown = "";
function preview() {
  const open = ui.preview ? editsOf().filter(e => e.status === "open") : [];
  const sig = JSON.stringify(open.map(e => [e.item, e.path, e.block, e.original, e.proposed]));
  if (sig === shown) return;
  shown = sig;
  for (const [id, d] of docs) if (JSON.stringify(d) !== base.get(id)) { for (const k of Object.keys(d)) delete d[k]; Object.assign(d, baseDoc(id)); }
  for (const e of open) if (docs.has(e.item)) applyEdit(docs.get(e.item), e);
  const y = scrollY; window.dispatchEvent(new Event("seqa:render")); scrollTo(0, y);
}
function changed(c) { if (c === "edits") preview(); if (!draft && !typing()) draw(); }
const typing = () => panel.contains(document.activeElement) && document.activeElement.tagName === "TEXTAREA";

// ---------- screenshots ----------
let assets = null, sending = 0;   // the host's picture store, and how many uploads are under way
const shotUrl = id => "/_blob/" + encodeURIComponent(id);
if (typeof window.claude?.use === "function") window.claude.use("assets").then(a => { assets = a; if (a && ui.tab === "edits" && !typing()) draw(); }, () => {});
/** Smaller to send, and without a photo's hidden details such as its place. A picture this browser cannot read goes as it is. */
async function shrink(file) {
  try {
    const img = await createImageBitmap(file), k = Math.min(1, 2400 / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(done => c.toBlob(b => done(b ?? file), "image/jpeg", 0.88));
  } catch { return file; }
}
const dropShot = id => assets?.delete(id).catch(() => {});
async function addShots(files) {
  const d = draft, pics = [...files].filter(f => f.type.startsWith("image/")); if (!assets || !d || !pics.length) return;
  let bad = null; sending += pics.length; setStatus(`Sending ${pics.length} picture${pics.length > 1 ? "s" : ""}…`); draw();
  for (const f of pics) {
    try { const a = await assets.upload(await shrink(f)); if (draft === d) { (d.shots ??= []).push(a.id); (d.added ??= []).push(a.id); } else dropShot(a.id); }
    catch (e) { bad = e?.message ?? "unknown error"; }
    sending--;
  }
  if (draft === d) { setStatus(bad ? `A picture was not added: ${bad}` : "Added. Press Save to keep it.", !!bad); draw(); }
}
function zoom(src, alt, back) { const big = el("button", { class: "rv-big", "aria-label": "Close the screenshot", onclick: () => { big.remove(); back?.focus(); } }, el("img", { src, alt })); document.body.append(big); big.focus(); }
const thumbs = (ids, onRemove) => ids?.length ? el("div", { class: "rv-thumbs" }, ids.map((id, i) => { const alt = `Your screenshot ${i + 1}`; return el("span", {}, el("button", { class: "rv-thumb", "aria-label": `Show ${alt.toLowerCase()} larger`, onclick: e => zoom(shotUrl(id), alt, e.currentTarget) }, el("img", { src: shotUrl(id), alt })), onRemove ? el("button", { class: "secondary rv-drop", "aria-label": `Remove screenshot ${i + 1}`, onclick: () => onRemove(id) }, "Remove") : null); })) : null;
function shotBox(d) {
  if (!assets) return store?.local ? el("p", { class: "muted" }, "Pictures cannot be saved here. Add them to your chat with Claude.") : null;
  const file = el("input", { type: "file", accept: "image/*", multiple: true, hidden: true, id: "rv-file", onchange: e => addShots(e.target.files) });
  return [thumbs(d.shots, id => { d.shots = d.shots.filter(x => x !== id); (d.dropped ??= []).push(id); draw(); }), file, el("button", { class: "secondary rv-add", disabled: sending > 0, onclick: () => file.click() }, sending ? "Sending…" : d.shots?.length ? "Add more screenshots" : "Add screenshots")];
}
addEventListener("paste", e => { if (draft && assets && [...e.clipboardData?.files ?? []].some(f => f.type.startsWith("image/"))) { e.preventDefault(); addShots(e.clipboardData.files); } });

// ---------- app features: learn one, or test it ----------
const featureOf = id => FEATURES.find(f => f.id === id);
const nameOf = e => e.feature ? featureOf(e.feature)?.title ?? e.feature : docs.get(e.item)?.title ?? e.item;
const printOf = f => hash(f.steps.map(s => [s.id, s.do, s.see].join("\u0001")).join("\u0002"));
const here = s => phone() && s.phone ? { ...s, ...s.phone } : s;   // a step can read differently on a phone
const testOf = f => { const r = data.features[f.id]; return r?.print === printOf(f) ? r.steps ?? {} : {}; };
const putTest = (f, s, v) => write("put", "features", f.id, { steps: { ...testOf(f), [s.id]: v }, print: printOf(f), build: BUILD, at: new Date().toISOString() });
const lastNote = (f, s) => editsOf().filter(e => e.feature === f.id && e.step === s.id).at(-1);
function replyBox(f, s) {
  const e = lastNote(f, s);
  return e?.reply ? el("div", { class: "notice" }, el("strong", {}, "Claude: "), e.reply, e.status === "applied" && testOf(f)[s.id] === "bad" ? " Please test this step again." : "") : null;
}
// What was tried in this visit. It survives a reload, but not a new version of the app.
const seenKey = "seqa-review-tried", kept = (() => { try { return JSON.parse(sessionStorage.getItem(seenKey)); } catch { return null; } })();
const tried = new Set(kept?.build === BUILD ? kept.tried : []), points = () => Number(/(\d+) XP/.exec(document.getElementById("chip")?.textContent ?? "")?.[1] ?? 0), hadPoints = memo.get("seqa-review-points", 0) > 0;
const mark = k => { if (tried.has(k)) return false; tried.add(k); try { sessionStorage.setItem(seenKey, JSON.stringify({ build: BUILD, tried: [...tried] })); } catch { /* this page only */ } return true; };
const kindsNow = () => pageKinds(location.hash, id => docs.get(id));
const seenAt = q => [...document.querySelectorAll(q)].filter(x => x.getClientRects().length);
const seesIn = f => (c, key) => c.click ? tried.has(`${f.id}/${key}`) : c.hash ? location.hash === c.hash : c.returned ? hadPoints : seenAt(c.at).some(x => !c.text || new RegExp(c.text).test(x.textContent));
const answered = (f, s) => !!testOf(f)[s.id], metIn = (f, s) => tried.has(`${f.id}/${s.id}`) || answered(f, s);
const blockOf = (f, s) => blocker(f, here(s), { kinds: kindsNow(), met: x => metIn(f, x), sees: seesIn(f) });
/** Notes each step that has now been tried. True if there was a new one. */
function sweep() {
  let fresh = false; memo.set("seqa-review-points", points());
  for (const f of FEATURES) for (const s of f.steps) { const d = here(s).done; if (d && !d.click && blockOf(f, s)?.try && seesIn(f)(d, s.id)) fresh = mark(`${f.id}/${s.id}`) || fresh; }
  return fresh;
}
addEventListener("click", e => {
  if (picking) return;
  for (const f of FEATURES) for (const s0 of f.steps) {
    const s = here(s0), hit = d => d?.click && e.target.closest?.(d.click);
    (s.needs ?? []).forEach((n, i) => { if (hit(n.done)) mark(`${f.id}/${s.id}/${i}`); });
    if (hit(s.done) && blockOf(f, s0)?.try) mark(`${f.id}/${s.id}`);
  }
  refresh();
}, true);
let waiting = 0, looked = "";
const lookOf = f => f ? JSON.stringify([f.id, ui.step, kindsNow(), f.steps.map(s => blockOf(f, s))]) : "";
/** The app changed under the panel: see what was tried, and move on from a step that already has its answer. */
function refresh() {
  sweep();   // at once: what shows that a step was tried can be gone a moment later
  clearTimeout(waiting); waiting = setTimeout(() => {
    const f = featureOf(ui.feature); if (!f || draft) return;
    const k = kindsNow(), cur = f.steps[ui.step];
    if (ui.side === "test" && cur && answered(f, cur)) { const n = f.steps.findIndex(s => fits(f, s, k) && !answered(f, s) && tried.has(`${f.id}/${s.id}`)); if (n >= 0) ui.step = n; }
    if (lookOf(f) !== looked && !typing()) draw();
  }, 60);
}
const watcher = new MutationObserver(refresh);
watcher.observe($view, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "open", "aria-pressed"] });
watcher.observe(document.getElementById("chip"), { childList: true }); watcher.observe(document.body, { childList: true });
let ownMove = false, pageNow = null, cameFrom = [];
/** Shows the step that belongs to the page you are on. */
function follow() {
  const kinds = kindsNow(); if (pageNow?.hash !== location.hash) { cameFrom = pageNow?.kinds ?? []; pageNow = { hash: location.hash, kinds }; }
  if (ownMove) { ownMove = false; return; }
  if (draft) return;
  const to = pickStep(FEATURES, { feature: ui.feature, step: ui.step }, { kinds, from: cameFrom, met: metIn, answered: (f, s) => ui.side === "test" && answered(f, s) });
  if (to.feature !== ui.feature || to.step !== ui.step) { ui.feature = to.feature; ui.step = to.step; keepUi(); }
}
function moveTo(hash) { if ((location.hash || "#/today") === hash) return; ownMove = true; location.hash = hash; }
/** Takes you to what must come first, and outlines it. */
function takeMe(f, s, b) {
  if (phone()) { showPanel("bar"); draw(); }
  const there = b.on.some(k => kindsNow().includes(k)); if (!there) moveTo(b.open);
  setTimeout(() => { const go = b.press && seenAt(b.press)[0]; if (go) go.click(); setTimeout(() => { const left = blockOf(f, s)?.do, at = left ? b.at : here(s).at; if (at) outline(at); setStatus(left ? "Do this first. Then this step is ready." : "You are there. Now try the step."); }, 60); }, there ? 0 : 120);
}
const firstBox = b => b?.do ? el("div", { class: "rv-first" }, el("strong", {}, "First: "), b.do) : null;
function stepButtons(f, s, n) {
  const v = testOf(f)[s.id], at = here(s).at, b = blockOf(f, s);
  const problem = el("button", { class: "bad secondary", "aria-pressed": String(v === "bad"), onclick: async () => { ui.step = n; if (await putTest(f, s, "bad")) openAppNote(f, s); } }, "Problem");
  if (b?.do) return [el("button", { onclick: () => { ui.step = n; keepUi(); takeMe(f, s, b); } }, "Take me there"), ui.side === "test" ? problem : null];
  return [ui.side === "test" ? [el("button", { class: "ok secondary", disabled: !!b, title: b ? "Try the step first" : null, "aria-pressed": String(v === "ok"), onclick: () => { ui.step = n; putTest(f, s, v === "ok" ? null : "ok"); } }, "Works"), problem] : null,
    at ? el("button", { class: "secondary", onclick: () => { ui.step = n; if (phone()) { showPanel("bar"); draw(); } showMe(f, here(s)); } }, "Show me") : null];
}
/** The phone's slim bar: one step at a time, with the app in view above it. */
function barStep(f) {
  const n = Math.min(ui.step, f.steps.length - 1), s = f.steps[n], last = n === f.steps.length - 1;
  const go = k => { ui.step = k; setStatus(""); keepUi(); draw(); };
  const b = blockOf(f, s);
  return [el("p", { class: "do" }, el("strong", {}, `Step ${n + 1} of ${f.steps.length}: `), here(s).do), b?.do ? firstBox(b) : el("p", { class: "see" }, "You should see: ", here(s).see), replyBox(f, s),
    el("div", { class: "row" }, stepButtons(f, s, n), last ? el("button", { onclick: () => openFeature(null) }, "Done") : el("button", { onclick: () => go(n + 1) }, "Next"))];
}
function backToFeature(d) { ui.tab = "features"; if (phone()) showPanel(d.step ? "bar" : "full"); }
const resultOf = f => {
  const r = data.features[f.id]; if (!r) return null;
  const v = f.steps.map(s => r.steps?.[s.id]);
  return r.print !== printOf(f) ? "again" : v.includes("bad") ? "bad" : v.every(x => x === "ok") ? "ok" : v.some(Boolean) ? "part" : null;
};
const RESULT = { ok: ["Works", " done"], bad: ["Problem", " next"], part: ["Started", ""], again: ["Test again", " next"] };
const resultTag = f => { const r = RESULT[resultOf(f)]; return r ? el("span", { class: "tag" + r[1] }, r[0]) : null; };
function outline(at) {
  document.querySelectorAll(".rv-show").forEach(x => x.classList.remove("rv-show"));
  const t = seenAt(at)[0]; if (!t) return false;
  t.classList.add("rv-show"); if (!panel.contains(t)) t.scrollIntoView({ block: "center" });
  clearTimeout(outline.timer); outline.timer = setTimeout(() => t.classList.remove("rv-show"), 4000);
  return true;
}
function showMe(f, s) {
  const go = () => setStatus(outline(s.at) ? "Outlined in the app." : "That appears after the step before it.");
  if (/^#(nav|chip)\b/.test(s.at) || (fits(f, s, kindsNow()) && seenAt(s.at).length)) return go();
  moveTo(s.open ?? f.open); setTimeout(go, 120);
}
function picture(f) {
  const img = el("img", { class: "rv-shot", src: `review/shots/${f.id}.jpg`, alt: `Screenshot: ${f.title}`, loading: "lazy" });
  const b = el("button", { class: "rv-shotbtn", "aria-label": "Show the screenshot larger", onclick: () => zoom(img.src, img.alt, b) }, img);
  img.addEventListener("error", () => b.remove());
  return b;
}
function openFeature(id) {
  const f = featureOf(id), left = f && ui.side === "test" ? f.steps.findIndex(s => !testOf(f)[s.id]) : 0;
  ui.feature = id; ui.step = Math.max(left, 0); ui.tab = ui.last = "features"; keepUi();
  if (phone()) { setStatus(""); showPanel(f ? "bar" : "full"); }
  const s = f?.steps[ui.step]; if (f && !fits(f, s, kindsNow())) moveTo(s.open ?? f.open);
  draw();
}
function tabFeatures() {
  const test = ui.side === "test", f = featureOf(ui.feature);
  if (!f) return [
    el("p", {}, test ? "Pick a feature and try each step. Say if it works." : "Pick a feature to learn what it does and how to use it."),
    test ? el("p", { class: "muted" }, `${FEATURES.filter(x => ["ok", "bad"].includes(resultOf(x))).length} of ${FEATURES.length} tested.`) : null,
    el("div", { class: "rv-list" }, FEATURES.map(x => el("button", { onclick: () => openFeature(x.id) }, x.title, test ? resultTag(x) : null)))];
  const kinds = kindsNow(), also = FEATURES.filter(x => x !== f && x.follow !== false && x.steps.some(s => fits(x, s, kinds)));
  const i = FEATURES.indexOf(f), next = FEATURES[i + 1], fresh = data.features[f.id]?.print === printOf(f);
  const step = (s, n) => el("li", { class: n === ui.step ? "now" : null, "aria-current": n === ui.step ? "step" : null }, el("div", {}, el("strong", {}, `${n + 1}. `), here(s).do), el("div", { class: "see" }, "You should see: ", here(s).see), firstBox(blockOf(f, s)), replyBox(f, s), el("div", { class: "row" }, stepButtons(f, s, n)));
  return [
    el("button", { class: "secondary", onclick: () => openFeature(null) }, "All features"),
    el("h3", {}, f.title, " ", test ? resultTag(f) : null), el("p", {}, f.what), picture(f),
    test && data.features[f.id] && !fresh ? el("p", { class: "notice" }, "The steps changed after you tested this. Please test it again.") : null,
    el("h3", {}, test ? "Try each step" : "How to use it"), test ? el("p", { class: "muted" }, "Works opens up once you have tried the step. The steps change as you move around the app.") : null, el("ol", { class: "rv-steps" }, f.steps.map(step)),
    also.length ? el("p", {}, "Also on this page: ", el("span", { class: "row" }, also.map(x => el("button", { class: "secondary", onclick: () => openFeature(x.id) }, x.title)))) : null,
    el("div", { class: "row" }, test ? null : el("button", { onclick: () => { ui.side = "test"; keepUi(); draw(); } }, "Test this feature"),
      el("button", { class: "secondary", onclick: () => openAppNote(f, null) }, "Suggest an improvement")),
    next ? el("p", {}, el("button", { class: "secondary", onclick: () => openFeature(next.id) }, `Next: ${next.title}`)) : null];
}
function openAppNote(f, s) {
  const old = s && editsOf().find(e => e.feature === f.id && e.step === s.id && !["applied", "declined"].includes(e.status));
  draft = old ? structuredClone(old) : { key: null, item: null, feature: f.id, step: s?.id ?? null, path: null, block: null, label: s ? `Problem at step ${f.steps.indexOf(s) + 1}` : "Improvement", question: s ? `${here(s).do} You should see: ${here(s).see}` : null, original: null, proposed: null, note: "" };
  ui.tab = "edits"; showPanel(); draw(); panel.querySelector("#rv-note")?.focus();
}

// ---------- what is on screen ----------
const route = () => (location.hash.replace(/^#\//, "") || "today").split("/");
let refItem = null;
function currentItem() {
  const [a, b] = route();
  if ((a === "item" || a === "track") && docs.has(b)) return b;
  return a === "reference" ? refItem : null;
}
const hrefOf = id => { const d = docs.get(id); return d.kind === "track" ? `#/track/${id}` : d.kind === "setr-event" ? "#/reference" : `#/item/${id}`; };
function goTo(id) { if (docs.get(id).kind === "setr-event") refItem = id; location.hash = hrefOf(id); draw(); if (refItem === id) setTimeout(() => document.getElementById(id)?.scrollIntoView(), 80); }
// Review order: each course's track, step by step, then the track page, its reference entry, then what is left (concepts).
const order = (() => {
  const seq = ev => B.pkmSetrEvents.find(e => e.id === ev)?.sequence ?? 99, first = t => Math.min(...t.tiers.flatMap(x => x.steps).map(s => { const g = docs.get(s)?.group; return g === "Team" ? 0 : g ? B.pkmSetrEvents.find(e => e.abbr === g)?.sequence ?? 99 : 99; }));
  const ids = [...B.tracks].sort((a, b) => first(a) - first(b)).flatMap(t => [...t.tiers.flatMap(x => x.steps), t.id]);
  return [...new Set([...ids, ...[...B.setrReference].sort((a, b) => seq(a.id) - seq(b.id)).map(r => r.id), ...docs.keys()])];
})();
const verdictOf = id => { const r = data.reviews[id]; return r?.verdict ? { ...r, stale: r.print !== prints.get(id) } : null; };
const nextToReview = from => { const i = Math.max(0, order.indexOf(from) + (from ? 1 : 0)); return [...order.slice(i), ...order.slice(0, i)].find(id => id !== from && (!verdictOf(id) || verdictOf(id).stale)) ?? null; };

// ---------- picking text ----------
let picking = false;
function setPicking(on) { picking = on; document.body.classList.toggle("rv-pick", on); if (!on) $view.querySelectorAll(".rv-hover").forEach(x => x.classList.remove("rv-hover")); }
const STOPS = "li,td,th,p,h2,h3,legend,label,dt,dd,.choice,.cell,.asklabel,.callout,.notice";
function findField(node) {
  const start = node.closest?.(STOPS); if (!start || !$view.contains(start)) return null;
  const card = start.closest('.card[id^="setr-"]'); if (card) refItem = card.id;
  const id = currentItem(); if (!id) return null;
  const fields = listFields(docs.get(id)).map(f => ({ f, u: unitsOf(f) }));
  const row = start.closest("tr"), nodes = [...(row ? [row] : [])];
  for (let n = start; n && n !== $view; n = n.parentElement) nodes.push(n);
  const scope = card ?? $view;
  for (const n of nodes.slice(0, 5)) {
    const k = keyOf(n.textContent); if (!k) continue;
    const hits = fields.filter(x => x.u.includes(k));
    if (hits.length) { const same = [...scope.querySelectorAll(n.tagName)].filter(x => keyOf(x.textContent) === k); return { id, f: hits[Math.min(same.indexOf(n), hits.length - 1)].f, node: n }; }
    if (n === row) continue;
    const part = fields.flatMap(x => x.u.filter(u => u.length >= 10 && k.includes(u)).map(u => ({ f: x.f, len: u.length }))).sort((a, b) => b.len - a.len)[0];   // a label sits in front of the text on screen
    if (part && part.len >= k.length * 0.4) return { id, f: part.f, node: n };
  }
  return null;
}
$view.addEventListener("pointerover", e => { if (!picking) return; $view.querySelectorAll(".rv-hover").forEach(x => x.classList.remove("rv-hover")); e.target.closest?.(STOPS)?.classList.add("rv-hover"); });
$view.addEventListener("click", e => {
  if (!picking) return;
  e.preventDefault(); e.stopPropagation();
  const hit = findField(e.target);
  if (!hit) { setStatus(currentItem() ? "That text comes from the app, not the course. Use Comment instead." : "Open a lesson, boss, quest or concept first, then pick its text.", true); return; }
  setPicking(false); setStatus("Change the text, then save."); openField(hit.id, hit.f);
  $view.querySelectorAll(".rv-picked").forEach(x => x.classList.remove("rv-picked")); hit.node.classList.add("rv-picked");
}, true);

// ---------- the edit form ----------
let draft = null;   // { key, item, path, block, label, original, proposed, note, question }
function openField(item, f) {
  // Text already changed by an open edit: carry on with that edit
  const mine = editsOf(item).find(e => e.status === "open" && e.path === f.path && (f.block === null || splitBlocks(e.proposed ?? "").includes(f.text) || e.original === f.text));
  if (mine) draft = structuredClone(mine);
  else {
    const at = listFields(baseDoc(item)).filter(x => x.path === f.path), src = at.find(x => x.block === f.block && x.text === f.text) ?? at.find(x => x.text === f.text) ?? f;
    draft = { key: null, item, path: src.path, block: src.block, label: src.label, original: src.text, proposed: src.text, note: "" };
  }
  ui.tab = "edits"; showPanel(); draw(); panel.querySelector("#rv-proposed")?.focus();
}
function openComment(item, question = null) {
  const mine = question && editsOf(item).find(e => e.question === question);
  draft = mine ? structuredClone(mine) : { key: null, item, path: null, block: null, label: question ? "Answer" : "Comment", original: null, proposed: null, note: "", question };
  ui.tab = "edits"; showPanel(); draw(); panel.querySelector("#rv-note")?.focus();
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
async function saveDraft() {
  const d = draft, same = d.path && d.proposed.trim() === d.original.trim();
  if (sending) { setStatus("Wait for the pictures to finish.", true); return; }
  if ((!d.path || same) && !d.note.trim() && !d.shots?.length) { setStatus("Change the text, write a comment or add a screenshot first.", true); return; }
  if (d.path && d.block === null && !d.proposed.trim()) { setStatus("This text cannot be empty. Write a comment if it should go.", true); return; }
  const { key, added, dropped, ...v } = d;
  const ok = await write("put", "edits", key ?? (d.key = newId()), { ...v, kind: d.feature ? "app" : docs.get(d.item)?.kind ?? null, page: location.hash, screen: `${innerWidth}x${innerHeight}`, status: "open", reply: v.reply ?? null, build: BUILD, at: new Date().toISOString() });
  if (!ok) return;
  dropped?.forEach(dropShot);   // only now: until the save, the old version still shows them
  setStatus("Saved. Say \"pick up my edits\" to Claude when you are ready."); if (d.feature) backToFeature(d); else ui.tab = "edits";
  draft = null; $view.querySelectorAll(".rv-picked").forEach(x => x.classList.remove("rv-picked")); preview(); draw();
}
function form() {
  const d = draft, set = k => e => { d[k] = e.target.value; };
  return [el("h3", {}, `${nameOf(d)}: ${d.label}`),
    d.question ? el("p", {}, d.question) : null,
    d.path ? [el("details", {}, el("summary", {}, "Text now"), el("div", { class: "rv-was" }, d.original)),
      el("label", { class: "block", for: "rv-proposed" }, "Your version"),
      el("textarea", { id: "rv-proposed", rows: Math.min(14, 3 + Math.ceil(d.proposed.length / 45)), oninput: set("proposed") }),
      d.block !== null ? el("p", { class: "muted" }, "Keep marks such as ##, -, |, > good: and **bold**. They set the layout. Empty the box to remove this part.") : null] : null,
    el("label", { class: "block", for: "rv-note" }, d.path ? "Why, or a comment (optional)" : d.feature ? (d.step ? "What happened instead?" : "What should change?") : d.question ? "Your answer" : "Comment"),
    el("textarea", { id: "rv-note", rows: d.path ? 2 : 5, oninput: set("note") }),
    shotBox(d),
    el("div", { class: "row" }, el("button", { class: "rv-save", onclick: saveDraft }, "Save"), el("button", { class: "secondary", onclick: () => { d.added?.forEach(dropShot); if (d.feature) { backToFeature(d); setStatus(""); } draft = null; draw(); } }, "Cancel"))];
}

// ---------- tabs ----------
const CHECKS = {
  lesson: [["facts", "The facts are right"], ["plain", "A new engineer would understand it"], ["quiz", "The quiz answers and reasons are right"], ["guides", "The guides listed are the right ones"]],
  exercise: [["facts", "The situation is realistic"], ["answer", "The answer or ratings are right"], ["fix", "The fix is what you would do"], ["decoys", "In a boss battle, only one card fits the story"]],
  quest: [["steps", "The steps make sense in this order"], ["worth", "It is worth doing"]],
  concept: [["facts", "The meaning is right"], ["plain", "The words are plain"]],
  track: [["order", "The order works"], ["capstone", "The capstone is a fair test"]],
  "setr-event": [["entry", "Ready to start: complete and right"], ["exit", "Done when: complete and right"], ["docs", "The document list is right"]]
};
const HOW = {
  lesson: "Turn the cards as a new engineer would. Then take the quiz, once with a wrong answer. To see all the text, press See it as one page.",
  exercise: "Decide your answer before you play. If you disagree, that is what we need to know.",
  quest: "Read the steps. You do not have to do them all.", concept: "Check the meaning and each term.",
  track: "Look at the order of the steps and the final task.", "setr-event": "Compare the lists with how you run this review."
};
function tabGuide(id) {
  const n = order.filter(x => { const v = verdictOf(x); return v && !v.stale; }).length, next = nextToReview(id);
  const qs = (FOCUS[id] ?? []).map(q => ({ q, done: editsOf(id).some(e => e.question === q) }));
  const waiting = Object.entries(FOCUS).flatMap(([i, l]) => l.map(q => [i, q])).filter(([i, q]) => docs.has(i) && i !== id && !editsOf(i).some(e => e.question === q));
  return [
    id ? [el("h3", {}, docs.get(id).title), el("p", {}, HOW[docs.get(id).kind]),
      isGenerated(docs.get(id)) ? el("p", { class: "notice" }, "The table here comes from the shared Workbench data. Comment on it, and the fix is made at the source.") : null,
      el("div", { class: "row" }, el("button", { onclick: () => pickMode() }, "Pick text to change"), el("button", { class: "secondary", onclick: () => openComment(id) }, "Comment")),
      qs.length ? [el("h3", {}, "Question for you"), qs.map(({ q, done }) => el("div", { class: "rv-edit" }, el("p", {}, q), el("button", { class: "secondary", onclick: () => openComment(id, q) }, done ? "Change my answer" : "Answer")))] : null]
      : [el("h3", {}, "How to review"), el("ol", {}, el("li", {}, "Open any lesson, boss, quest or concept."), el("li", {}, "Press Pick text to change, then tap the text. Write your version and save. The page shows it at once."), el("li", {}, "Switch to Test to say if the item is right."), el("li", {}, "Ask Claude to pick up your changes when you are ready.")),
        route()[0] === "reference" ? el("p", {}, "On this page, tap any text in a review's card to choose that review.") : null, route()[0] === "reference" ? el("button", { onclick: () => pickMode() }, "Pick text to change") : null],
    el("p", { class: "notice" }, "Do not type program details, names or CUI. The course is public."),
    el("h3", {}, "Progress"), el("p", {}, `${n} of ${order.length} items tested.`),
    next ? el("button", { onclick: () => goTo(next) }, id || n ? "Next item to test" : "Start with the first lesson") : null,
    waiting.length ? [el("h3", {}, "Other questions for you"), el("ul", { class: "plain" }, waiting.map(([i, q]) => el("li", {}, el("a", { href: hrefOf(i) }, docs.get(i).title), el("div", { class: "muted" }, short(q, 120)))))] : null
  ];
}
function tabTest(id) {
  if (!id) return [el("p", {}, "Open an item to test it."), el("button", { onclick: () => goTo(nextToReview(null) ?? order[0]) }, "Next item to test")];
  const d = docs.get(id), r = data.reviews[id] ?? {}, v = verdictOf(id);
  const put = p => write("put", "reviews", id, { kind: d.kind, verdict: r.verdict ?? null, checks: r.checks ?? {}, ...p, print: prints.get(id), build: BUILD, at: new Date().toISOString() });
  const next = nextToReview(id);
  return [el("h3", {}, d.title),
    v?.stale ? el("p", { class: "notice" }, "This changed after you tested it. Please look again.") : null,
    CHECKS[d.kind].map(([k, label]) => el("label", { class: "tick" }, el("input", { type: "checkbox", checked: !!r.checks?.[k], onchange: e => put({ checks: { ...(r.checks ?? {}), [k]: e.target.checked } }) }), label)),
    el("h3", {}, "Your result"),
    el("div", { class: "row" }, [["ok", "Looks right"], ["changes", "Needs changes"]].map(([k, label]) => el("button", { class: r.verdict === k ? "" : "secondary", "aria-pressed": String(r.verdict === k), onclick: () => put({ verdict: r.verdict === k ? null : k }) }, label))),
    r.verdict === "changes" && !editsOf(id).some(e => e.status === "open") ? el("p", { class: "muted" }, "Now say what to change: pick the text, or leave a comment.") : null,
    el("div", { class: "row", style: null }, el("button", { class: "secondary", onclick: () => pickMode() }, "Pick text to change"), el("button", { class: "secondary", onclick: () => openComment(id) }, "Comment")),
    next ? el("p", {}, el("button", { class: "secondary", onclick: () => goTo(next) }, "Next item to test")) : null,
    el("details", { class: "rv-fields" }, el("summary", {}, "All text in this item, hidden text too"),
      listFields(d).map(f => el("button", { onclick: () => openField(id, f) }, el("small", {}, f.label), short(f.text))))];
}
const STATE = { open: "Waiting", applied: "Done", question: "Claude has a question", declined: "Not changed" };
function tabEdits(id) {
  if (draft) return form();
  const list = editsOf().reverse(), here = list.filter(e => e.item === id), rest = list.filter(e => e.item !== id);
  const row = e => el("div", { class: "rv-edit" },
    el("div", { class: "row" }, e.feature ? el("a", { href: "#", onclick: ev => { ev.preventDefault(); openFeature(e.feature); } }, nameOf(e)) : el("a", { href: docs.has(e.item) ? hrefOf(e.item) : null }, nameOf(e)), el("span", { class: "tag" + (e.status === "applied" ? " done" : e.status === "question" ? " next" : "") }, STATE[e.status] ?? e.status)),
    el("div", { class: "muted" }, e.label), e.question ? el("div", { class: "muted" }, e.question) : null,
    e.path && e.proposed !== e.original ? el("div", { class: "new" }, e.proposed.trim() ? short(e.proposed, 260) : "Remove this part") : null, e.note ? el("p", {}, e.note) : null, thumbs(e.shots),
    e.reply ? el("div", { class: "reply" }, el("strong", {}, "Claude: "), e.reply) : null,
    e.status === "applied" ? null : el("div", { class: "row" }, el("button", { class: "secondary", onclick: () => { draft = structuredClone(e); draw(); } }, "Change"), el("button", { class: "secondary", onclick: async ev => { const b = ev.currentTarget; if (b.dataset.sure) { if (await write("del", "edits", e.key)) e.shots?.forEach(dropShot); } else { b.dataset.sure = "1"; b.textContent = "Really delete?"; } } }, "Delete")));
  return [
    el("div", { class: "row" }, id ? el("button", { onclick: () => pickMode() }, "Pick text to change") : null, el("button", { class: "secondary", onclick: copyAll }, "Copy all")),
    el("label", { class: "tick" }, el("input", { type: "checkbox", checked: ui.preview, onchange: e => { ui.preview = e.target.checked; keepUi(); preview(); } }), "Show my changes in the page"),
    list.length ? null : el("p", { class: "muted" }, "No feedback yet."),
    here.length ? [el("h3", {}, "On this item"), here.map(row)] : null, rest.length ? [el("h3", {}, here.length || id ? "Everywhere else" : "All changes"), rest.map(row)] : null];
}
async function copyAll() {
  const text = JSON.stringify({ format: "seqa-review", build: BUILD, edits: editsOf().map(({ key, ...e }) => ({ id: key, ...e })), reviews: data.reviews, features: data.features }, null, 1);
  try { await navigator.clipboard.writeText(text); setStatus("Copied. Paste it to Claude."); }
  catch { const t = el("textarea", { rows: 8, readonly: true }); t.value = text; bodyEl.prepend(el("p", {}, "Select all of this and copy it:"), t); t.select(); }
}
function pickMode() { if (phone()) hidePanel(); setPicking(true); setStatus("Tap the text you want to change. Press Escape to stop."); openBtn.textContent = "Stop picking"; if (!panel.hidden) draw(); }

// ---------- panel ----------
// On a phone the panel is closed, full (the whole screen) or bar (one step at the bottom, the app in view).
const small = matchMedia("(max-width: 640px)");
function phone() { return small.matches; }
let size = "full";
const barFeature = () => phone() && size === "bar" && ui.tab === "features" ? featureOf(ui.feature) : null;
const canShrink = () => ui.tab === "features" && !!featureOf(ui.feature);
const bodyEl = el("div", { class: "rv-body", role: "tabpanel", tabindex: 0 }), sideEl = el("div", { class: "rv-side", role: "group", "aria-label": "Guide or Test" }), tabsEl = el("div", { class: "rv-tabs", role: "tablist" }), statusEl = el("div", { class: "rv-status", role: "status" });
const modeBtn = el("button", { class: "rv-mode", onclick: () => { ui.mode = ui.mode === "dock" ? "float" : "dock"; keepUi(); place(); } });
const upBtn = el("button", { class: "rv-up", onclick: () => { if (swiped) return; showPanel(size === "bar" ? "full" : "bar"); draw(); } });
const sizer = el("div", { class: "rv-size", title: "Drag to resize" });
const head = el("div", { class: "rv-head" }, el("strong", {}, "Guide / Test"), upBtn, modeBtn, el("button", { onclick: () => hidePanel(), "aria-label": "Hide the panel" }, "Hide"));
const panel = el("aside", { class: "rv", "aria-label": "Guide and test panel" }, sizer, head, sideEl, tabsEl, bodyEl, statusEl);
const openBtn = el("button", { class: "rv-open", hidden: true, onclick: () => { setPicking(false); if (ui.tab === "features" && !featureOf(ui.feature)) follow(); showPanel(canShrink() ? "bar" : "full"); draw(); } }, "Guide / Test");
document.body.append(panel, openBtn);
const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
function place() {
  document.body.classList.toggle("rv-full", phone() && !panel.hidden && size === "full");
  if (phone()) {
    panel.className = "rv phone " + (size === "bar" ? "slim" : "full"); panel.style.left = panel.style.top = "";
    document.body.classList.remove("rv-docked"); document.body.style.paddingBottom = !panel.hidden && size === "bar" ? `${panel.offsetHeight}px` : "";
    return;
  }
  document.body.style.paddingBottom = "";
  const dock = ui.mode === "dock";
  panel.className = "rv " + ui.mode; modeBtn.textContent = dock ? "Pop out" : "Dock";
  document.documentElement.style.setProperty("--rv-w", `${clamp(ui.w, 260, innerWidth * 0.55)}px`);
  document.body.classList.toggle("rv-docked", !panel.hidden && dock);
  panel.style.left = dock ? "" : `${clamp(ui.x ?? innerWidth - panel.offsetWidth - 16, 4, innerWidth - panel.offsetWidth - 4)}px`;
  panel.style.top = dock ? "" : `${clamp(ui.y, 4, innerHeight - panel.offsetHeight - 4)}px`;
}
function showPanel(as = "full") { size = as; panel.hidden = false; openBtn.hidden = true; openBtn.textContent = "Guide / Test"; place(); }
function hidePanel() { panel.hidden = true; openBtn.hidden = false; place(); }
function drag(handle, move, when = () => true) {
  handle.addEventListener("pointerdown", e => {
    if (!when() || e.target.closest("button")) return;
    const from = { x: e.clientX, y: e.clientY, left: panel.offsetLeft, top: panel.offsetTop, w: panel.offsetWidth };
    handle.setPointerCapture(e.pointerId);
    const on = m => { move(from, m); place(); }, off = () => { handle.removeEventListener("pointermove", on); keepUi(); };
    handle.addEventListener("pointermove", on); handle.addEventListener("pointerup", off, { once: true }); handle.addEventListener("pointercancel", off, { once: true });
  });
}
drag(head, (f, m) => { ui.x = f.left + m.clientX - f.x; ui.y = f.top + m.clientY - f.y; }, () => !phone() && ui.mode === "float");
drag(sizer, (f, m) => { ui.w = f.w + f.x - m.clientX; }, () => ui.mode === "dock");
// Phone: swipe the top of the panel up to open it, down to shrink or hide it.
let swiped = false;
head.addEventListener("pointerdown", e => {
  swiped = false; if (!phone()) return;
  const stop = new AbortController();   // no pointer capture: it would swallow taps on the buttons
  addEventListener("pointercancel", () => stop.abort(), { signal: stop.signal });
  addEventListener("pointerup", u => {
    stop.abort(); const dy = u.clientY - e.clientY; if (Math.abs(dy) < 40) return;
    swiped = true; setTimeout(() => { swiped = false; }, 50);
    if (dy < 0) showPanel("full"); else if (size === "full" && canShrink()) showPanel("bar"); else return hidePanel();
    draw();
  }, { signal: stop.signal });
});
addEventListener("resize", place);
small.addEventListener("change", () => { if (!panel.hidden) showPanel(phone() && canShrink() ? "bar" : "full"); draw(); });
addEventListener("keydown", e => { if (e.key === "Escape" && picking) { setPicking(false); showPanel(); setStatus("Stopped picking."); draw(); } });

function drawStatus() { statusEl.textContent = status.text; statusEl.hidden = !status.text; statusEl.classList.toggle("bad", status.bad); }
let lastTab = "", shownStep = "";
function draw() {
  looked = lookOf(featureOf(ui.feature));
  const id = currentItem(), open = editsOf().filter(e => e.status === "open").length;
  sideEl.replaceChildren(...[["guide", "Guide"], ["test", "Test"]].map(([k, label]) => el("button", { "aria-pressed": String(ui.side === k), onclick: () => { ui.side = k; if (featureOf(ui.feature)) follow(); if (ui.tab === "edits" && !draft) ui.tab = ui.last; keepUi(); draw(); } }, label)));
  tabsEl.replaceChildren(...[["features", "Features"], ["content", "Content"], ["edits", open ? `Feedback (${open})` : "Feedback"]].map(([k, label]) => el("button", { role: "tab", "aria-selected": String(ui.tab === k), onclick: () => { ui.tab = k; if (k !== "edits") ui.last = k; keepUi(); draw(); } }, label)));
  const slim = barFeature();
  head.firstChild.textContent = phone() && canShrink() ? `${ui.side === "test" ? "Test" : "Guide"}: ${featureOf(ui.feature).title}` : "Guide / Test";
  upBtn.hidden = !phone() || !canShrink(); upBtn.textContent = slim ? "More" : "Shrink"; upBtn.setAttribute("aria-label", slim ? "Show all steps and the screenshot" : "Shrink to one step");
  const y = bodyEl.scrollTop, where = `${ui.side}/${ui.tab}/${ui.tab === "features" ? ui.feature : id}/${draft ? draft.key ?? "new" : ""}`;
  bodyEl.replaceChildren(...[slim ? barStep(slim) : ui.tab === "edits" ? tabEdits(id) : ui.tab === "features" ? tabFeatures() : ui.side === "test" ? tabTest(id) : tabGuide(id)].flat(Infinity).filter(x => x != null && x !== false));
  if (ui.tab === "edits" && draft) { if (draft.path) bodyEl.querySelector("#rv-proposed").value = draft.proposed; bodyEl.querySelector("#rv-note").value = draft.note ?? ""; }
  bodyEl.scrollTop = where === lastTab ? y : 0; lastTab = where;
  drawStatus(); if (phone()) place();
  const at = bodyEl.querySelector(".rv-steps .now"), key = ui.feature + "/" + ui.step; if (at && ui.tab === "features" && key !== shownStep) at.scrollIntoView({ block: "nearest" }); shownStep = at ? key : "";
  sweep();   // the panel's own steps show here
}
addEventListener("hashchange", () => {
  if (route()[0] !== "reference") refItem = null;
  sweep(); follow();
  if (phone() && !panel.hidden && size === "full" && !draft) { if (canShrink()) showPanel("bar"); else hidePanel(); }   // a link was followed: show its page
  draw();
});

// An update of this page reloads it: keep the place and any unsaved text.
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ hash: location.hash, draft }));
const start = d => { if (d?.hash) location.hash = d.hash; if (d?.draft && (d.draft.feature || docs.has(d.draft.item))) { draft = d.draft; ui.tab = "edits"; showPanel(); } follow(); draw(); };
if (phone()) hidePanel(); else showPanel();
sweep(); follow(); draw(); connect();
if (hot?.ready) hot.ready(start); else if (hot?.data) start(hot.data);
