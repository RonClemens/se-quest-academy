// SE Quest Academy: minimal UI over the engine. DOM is built with textContent only (no innerHTML).
import {
  buildCatalog, decodeCompact, encodeCompact, resolveTokens, scoreCheck, scoreRate, earnedXp, levelFor, dailyChallenges,
  parseBlocks, parseInline, completeItem, lmsSummary, allBadges, earnedBadges, streakInfo, trackCode, isoToday, createScormStorage, createBrowserStorage, createMemoryStorage
} from "./engine/index.js";

const bundle = window.SEQA_CONTENT;
const config = bundle.config;
const catalog = buildCatalog(bundle, config);
let overlay = window.SEQA_OVERLAY || {};   // program-specific text; held in memory only, never saved by this app

const storage = createScormStorage(window) ?? (() => { try { return createBrowserStorage(window.localStorage); } catch { return createMemoryStorage(); } })();
let state = decodeCompact(storage.load(), bundle.slots);
if (!state.track && bundle.lmsTrack) state = { ...state, track: bundle.lmsTrack };   // a package made for one course starts on it
window.addEventListener("pagehide", () => storage.close?.());

const T = s => resolveTokens(s, overlay);
const today = () => isoToday();

function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, "");
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null) e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return e;
}
const inline = text => parseInline(T(text)).map(s => s.bold ? el("strong", {}, s.text) : s.text);
const TONES = { good: "Good example", bad: "Weak example", note: "Key point", warn: "Watch out" };
const para = text => parseBlocks(text).map(b => {
  switch (b.type) {
    case "h": return el("h3", {}, inline(b.text));
    case "ul": case "ol": return el(b.type, {}, b.items.map(i => el("li", {}, inline(i))));
    case "table": return el("div", { class: "scroll" }, el("table", {}, el("thead", {}, el("tr", {}, b.head.map(h => el("th", { scope: "col" }, inline(h))))),
      el("tbody", {}, b.rows.map(r => el("tr", {}, r.map(c => el("td", {}, inline(c))))))));
    case "callout": return el("div", { class: "callout " + b.tone }, el("strong", {}, TONES[b.tone] + ": "), inline(b.text));
    default: return el("p", {}, inline(b.text));
  }
});
const guidance = d => d.guidance ? el("div", { class: "card guidance" }, el("h3", {}, "Your contract decides"),
  el("p", {}, `${T(d.guidance.topic)}: more than one guide exists. Use the one your contract's work statement (PWS) names.`),
  el("div", { class: "scroll" }, el("table", {}, el("thead", {}, el("tr", {}, ["Guide", "When it often applies"].map(h => el("th", { scope: "col" }, h)))),
    el("tbody", {}, d.guidance.options.map(o => el("tr", {}, el("td", {}, T(o.name)), el("td", {}, T(o.useWhen)))))))) : null;
const sources = d => d.meta.sources?.length ? el("div", { class: "muted sources" }, el("h3", {}, "Go to the source"), el("ul", {}, d.meta.sources.map(s => el("li", {}, s.citation)))) : null;
const link = (href, text, cls) => el("a", { href, class: cls }, text);

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove("show"), 3500);
}

function save() {
  storage.save(encodeCompact(state, bundle.slots));
  if (storage.report) {
    storage.report(lmsSummary(state, catalog, bundle.lmsTrack));
  }
}

function finish(id, score = 1, keepView = false) {
  const r = completeItem(state, catalog, config, id, { score, today: today() });
  state = r.state; save();
  const bits = [];
  if (r.xpGained > 0) bits.push(`+${r.xpGained} XP`);
  if (r.levelUp) bits.push(`Level ${r.level.level}: ${r.level.title}`);
  for (const b of r.newBadges) bits.push(`Badge: ${allBadges(catalog, config).find(x => x.id === b)?.title}`);
  if (r.challengeDone) bits.push("Daily challenge done");
  if (bits.length) toast(bits.join(" · "));
  if (keepView) { renderChip(); } else render();   // keepView: leave the result text on screen
}

// ---------- header and nav ----------
function renderChip() {
  const xp = earnedXp(state, catalog, config), lv = levelFor(xp, config), chip = document.getElementById("chip");
  const bar = el("div", { class: "bar", role: "progressbar", "aria-label": "XP to next level", "aria-valuemin": 0, "aria-valuemax": lv.span || 1, "aria-valuenow": lv.span ? lv.into : 1 }, el("span"));
  bar.firstChild.style.width = (lv.span ? Math.round((lv.into / lv.span) * 100) : 100) + "%";
  chip.replaceChildren(el("span", {}, `Level ${lv.level} ${lv.title}`), bar, el("span", {}, `${xp} XP`));
}
const NAV = [["today", "Today"], ["quests", "Quests"], ["tracks", "Tracks"], ["reference", "Reference"], ["badges", "Badges"], ["settings", "Settings"]];
function renderNav(route) {
  const section = route[0] === "item" ? "quests" : route[0] === "track" ? "tracks" : route[0];
  document.getElementById("nav").replaceChildren(...NAV.map(([k, label]) => el("a", { href: "#/" + k, "aria-current": k === section ? "page" : null }, label)));
  // On a phone the menu is one row that slides: keep the open page in view.
  const nav = document.getElementById("nav"), on = nav.querySelector("[aria-current]");
  if (on && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
}

// ---------- views ----------
const doneTag = id => state.done[id] !== undefined ? el("span", { class: "tag done" }, "Done") : null;
const itemLink = id => { const it = catalog.get(id); return it ? link("#/item/" + id, T(it.title)) : id; };

function viewToday() {
  const iso = today(), s = streakInfo(state, iso), ch = dailyChallenges(iso, catalog);
  const tr = state.track ? catalog.get(state.track) : null, next = tr ? catalog.nextStep(tr, state.done) : null;
  return el("div", {},
    el("h2", {}, "Today"),
    el("div", { class: "card" }, el("h3", {}, "Daily challenges"),
      el("p", { class: "muted" }, `Streak: ${s.current} day(s). Best: ${s.best}. Same three all day, new ones tomorrow.`),
      el("ul", { class: "plain" }, ch.map(c => el("li", {}, `${c.label}: `, itemLink(c.id), " ", doneTag(c.id))))),
    el("div", { class: "card" }, el("h3", {}, "Your track"),
      tr ? el("div", {}, el("p", {}, link("#/track/" + tr.id, T(tr.title))),
        next ? el("p", {}, "Next step: ", itemLink(next)) : el("p", {}, "All steps done. Open the track for the capstone."))
        : el("p", {}, "No track chosen yet. ", link("#/tracks", "Pick one"), " or explore freely.")),
    el("div", { class: "card" }, el("h3", {}, "Starter quests"),
      el("ul", { class: "plain" }, catalog.starters.map(q => el("li", {}, itemLink(q.id), " ", doneTag(q.id))))));
}

function viewQuests() {
  const group = (title, items) => el("div", { class: "card" }, el("h3", {}, title),
    items.length ? el("ul", { class: "plain" }, items.map(i => el("li", {}, itemLink(i.id), " ", doneTag(i.id)))) : el("p", { class: "muted" }, "None yet."));
  // One card per course, in PKM review order
  const byCourse = (title, items, eventOf) => [...bundle.pkmSetrEvents].sort((a, b) => a.sequence - b.sequence)
    .map(ev => [ev, items.filter(i => eventOf(i) === ev.id)]).filter(([, l]) => l.length).map(([ev, l]) => group(`${ev.abbr}: ${title}`, l));
  const eventOfLesson = l => bundle.pkmSetrEvents.find(e => e.abbr === l.group)?.id;
  return el("div", {}, el("h2", {}, "Quests"),
    group("Starter quests", catalog.starters),
    byCourse("quests", catalog.list.quest.filter(q => !q.starter), q => q.region),
    byCourse("lessons", catalog.list.lesson, eventOfLesson),
    byCourse("exercises and bosses", catalog.list.exercise, x => x.setrEvent),
    group("Concepts", catalog.list.concept));
}

function viewTracks() {
  return el("div", {}, el("h2", {}, "Tracks"),
    catalog.list.track.length ? catalog.list.track.map(t => {
      const p = catalog.trackProgress(t, state.done);
      return el("div", { class: "card" }, el("h3", {}, link("#/track/" + t.id, T(t.title))),
        el("p", {}, T(t.audience)),
        el("p", { class: "muted" }, `${p.done} of ${p.total} steps${p.capstoneDone ? ", capstone done" : ""}`),
        el("div", { class: "row" },
          state.track === t.id ? el("span", { class: "tag done" }, "Your track")
            : el("button", { class: "secondary", onclick: () => { state = { ...state, track: t.id }; save(); render(); } }, "Make this my track")));
    }) : el("p", {}, "No tracks yet."));
}

function viewTrack(id) {
  const t = catalog.get(id);
  if (!t || t.kind !== "track") return notFound();
  const p = catalog.trackProgress(t, state.done), next = catalog.nextStep(t, state.done);
  const cap = t.capstone;
  return el("div", {}, el("h2", {}, T(t.title)), el("p", {}, T(t.audience)),
    t.tiers.map(tier => el("div", { class: "card" }, el("h3", {}, tier.name),
      el("ul", { class: "plain" }, tier.steps.map(s => {
        const after = catalog.bestAfter(s, state.done);
        return el("li", {}, itemLink(s), " ", doneTag(s), s === next ? el("span", { class: "tag next" }, "Next") : null,
          after.length && state.done[s] === undefined ? el("div", { class: "muted" }, "Best after: ", after.flatMap((a, i) => [i ? ", " : "", itemLink(a)])) : null);
      })))),
    el("div", { class: "card" }, el("h3", {}, "Capstone: " + T(cap.title)), ...para(cap.brief),
      cap.arena ? el("div", { class: "notice" }, el("strong", {}, "Practice in the Workbench: "), T(cap.arena.instruction),
        el("div", { class: "muted" }, `App: ${cap.arena.app}, page: ${bundle.workbenchTabs[cap.arena.route] ?? cap.arena.route}${cap.arena.starterPack ? ", starter pack: " + cap.arena.starterPack : ""}`)) : null,
      state.done[t.id] !== undefined ? el("div", {}, el("p", { class: "right" }, "Capstone done."),
        t.report?.codeEnabled ? el("p", {}, "Track code: ", el("strong", {}, trackCode(t, state.name)), el("span", { class: "muted" }, " (a completion token for the LMS page, not proof)")) : null)
        : el("button", { disabled: !p.stepsComplete, onclick: () => finish(t.id) }, p.stepsComplete ? "Mark capstone done" : `Finish the ${p.total - p.done} remaining step(s) first`)));
}

function viewBadges() {
  const got = new Set(earnedBadges(state, catalog, config));
  return el("div", {}, el("h2", {}, "Badges"), el("div", { class: "card" }, el("ul", { class: "plain" },
    allBadges(catalog, config).map(b => el("li", {}, el("strong", {}, T(b.title)), " ", got.has(b.id) ? el("span", { class: "tag done" }, "Earned") : el("span", { class: "tag" }, "Not yet"), el("div", { class: "muted" }, b.how))))));
}

function viewReference() {
  const events = [...bundle.pkmSetrEvents].sort((a, b) => a.sequence - b.sequence);
  return el("div", {}, el("h2", {}, "Review reference"),
    el("p", { class: "muted" }, "A typical order. Your program's plan decides which reviews apply and when."),
    events.map(ev => {
      const ref = bundle.setrReference.find(r => r.id === ev.id);
      const section = (title, items) => items?.length ? [el("h3", {}, title), el("ul", {}, items.map(i => el("li", {}, inline(i))))] : [];
      return el("div", { class: "card", id: ev.id }, el("h3", {}, `${ev.abbr}: ${ev.name}`),
        ref ? [el("p", {}, inline(ref.purpose)), section("Key questions", ref.keyQuestions), section("Ready to start when", ref.entryCriteria), section("Done when", ref.exitCriteria), section("Documents", ref.artifacts), sources(ref)].flat()
          : el("p", { class: "muted" }, "Not written yet."));
    }));
}

function viewSettings() {
  const out = el("p", { class: "muted", id: "ov-status" }, Object.keys(overlay).length ? `Program overlay loaded (${Object.keys(overlay).length} values), kept in this tab only.` : "No program overlay loaded. Text uses generic wording.");
  const file = el("input", { type: "file", accept: ".json,application/json", id: "ov-file", onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (d.kind !== "overlay" || typeof d.tokens !== "object") throw new Error("not an overlay");
      overlay = d.tokens; render(); toast("Overlay loaded for this tab");
    } catch { toast("That file is not a valid overlay"); }
  } });
  const name = el("input", { type: "text", maxlength: 40, value: state.name, id: "name", "aria-label": "Your name (optional)", onchange: e => { state = { ...state, name: e.target.value.trim() }; save(); toast("Saved"); } });
  return el("div", {}, el("h2", {}, "Settings"),
    el("div", { class: "card" }, el("h3", {}, "Storage"), el("p", {}, `Progress is saved in: ${storage.kind}.`)),
    el("div", { class: "card" }, el("h3", {}, "Name (optional)"), el("p", { class: "muted" }, "Used only in your track code."), name),
    el("div", { class: "card" }, el("h3", {}, "Program overlay"), el("p", { class: "muted" }, "Load your program's private overlay file to replace generic wording. It is never stored or sent anywhere."), file, out),
    el("div", { class: "card" }, el("h3", {}, "Start over"), el("button", { class: "secondary", onclick: e => {   // asks on the button: some hosts block confirm()
      if (!e.currentTarget.dataset.sure) { e.currentTarget.dataset.sure = "1"; e.currentTarget.textContent = "Really erase? Press again"; return; }
      state = decodeCompact(null, bundle.slots); save(); render();
    } }, "Erase my progress")),
    el("p", { class: "muted" }, `Content ${bundle.versions.contentSchemaVersion}, PKM ${bundle.versions.pkmEntityModelVersion}, app ${bundle.versions.appVersion}.`));
}

function notFound() { return el("div", {}, el("h2", {}, "Not found"), el("p", {}, link("#/today", "Back to Today"))); }

// ---------- items ----------
function bestAfterNote(id) {
  const after = catalog.bestAfter(id, state.done);
  return after.length ? el("div", { class: "notice" }, "Best after: ", after.flatMap((a, i) => [i ? ", " : "", itemLink(a)])) : null;
}

function itemConcept(c) {
  return el("div", {}, el("h2", {}, T(c.title)), doneTag(c.id), bestAfterNote(c.id), el("p", {}, T(c.summary)),
    c.glossary?.length ? el("dl", {}, c.glossary.flatMap(g => [el("dt", {}, g.term), el("dd", {}, T(g.plain))])) : null,
    c.arena ? el("div", { class: "notice" }, el("strong", {}, "Practice: "), T(c.arena.instruction),
      el("div", { class: "muted" }, `App: ${c.arena.app}, page: ${bundle.workbenchTabs[c.arena.route] ?? c.arena.route}${c.arena.starterPack ? ", starter pack: " + c.arena.starterPack : ""}`)) : null,
    state.done[c.id] === undefined ? el("button", { onclick: () => finish(c.id) }, "I've got it") : null);
}

function itemQuest(q) {
  const boxes = q.steps.map((s, i) => el("input", { type: "checkbox", id: "qs" + i, onchange: () => { btn.disabled = !boxes.every(b => b.checked); } }));
  const btn = el("button", { disabled: true, onclick: () => finish(q.id) }, "Finish quest");
  return el("div", {}, el("h2", {}, T(q.title)), doneTag(q.id), el("p", {}, T(q.why)),
    el("ul", { class: "plain" }, q.steps.map((s, i) => el("li", {}, el("label", { for: "qs" + i }, boxes[i], " ", el("span", { class: "tag" }, s.type), " ", T(s.text), s.ref && catalog.get(s.ref) ? [" ", itemLink(s.ref)] : "")))),
    state.done[q.id] === undefined ? btn : null);
}

function itemLesson(l) {
  const form = el("form", { onsubmit: e => { e.preventDefault(); } });
  const qs = l.check?.questions ?? [];
  const result = el("div", { id: "result", "aria-live": "polite" });
  qs.forEach((q, i) => {
    const multi = q.answer.length > 1;
    form.append(el("fieldset", { class: "q" }, el("legend", {}, T(q.prompt)),
      q.choices.map((c, j) => el("label", {}, el("input", { type: multi ? "checkbox" : "radio", name: "q" + i, value: j }), " ", T(c)))));
  });
  const submit = el("button", { type: "button", onclick: () => {
    const answers = qs.map((_, i) => [...form.querySelectorAll(`input[name="q${i}"]:checked`)].map(x => +x.value));
    const r = scoreCheck(qs, answers, l.check.passMark ?? config.passMark);
    result.replaceChildren(el("p", { class: r.pass ? "right" : "wrong" }, `${r.correct} of ${r.total} right. ${r.pass ? "Passed." : "Not yet. Review the reasons and try again."}`),
      el("ul", { class: "plain" }, qs.map((q, i) => el("li", {}, T(q.why)))));
    if (r.pass) finish(l.id, r.score, true);
  } }, "Check my answers");
  return el("div", {}, el("h2", {}, T(l.title)), doneTag(l.id), l.minutes ? el("p", { class: "muted" }, `${l.minutes} min`) : null, bestAfterNote(l.id),
    el("ol", {}, l.steps.map(s => el("li", {}, el("span", { class: "tag" }, s.type), " ", T(s.text), s.ref && s.ref !== l.id && catalog.get(s.ref) ? [" ", itemLink(s.ref)] : null))),
    l.body ? para(l.body) : null, guidance(l),
    qs.length ? [el("h3", {}, "Knowledge check"), form, submit, result] : el("button", { onclick: () => finish(l.id) }, "Mark done"), sources(l));
}

function itemExercise(x) {
  if (x.mode === "knockout") {
    const reveal = el("div", { id: "reveal", hidden: true },
      el("h3", {}, T(x.failureMode.name)), el("p", {}, el("strong", {}, "Why it fails: "), T(x.failureMode.whyItFails)), el("p", {}, el("strong", {}, "Fix: "), T(x.failureMode.fix)),
      state.done[x.id] === undefined ? el("div", { class: "row" },
        el("button", { onclick: () => finish(x.id, 1) }, "I spotted it"), el("button", { class: "secondary", onclick: () => finish(x.id, 0.5) }, "I missed it")) : null);
    return el("div", {}, el("h2", {}, T(x.title)), doneTag(x.id), el("p", {}, T(x.scenario)),
      el("p", { class: "muted" }, "What is wrong with this review package? Decide first, then reveal."),
      el("button", { class: "secondary", onclick: e => { reveal.hidden = false; e.target.disabled = true; } }, "Reveal the failure mode"), reveal);
  }
  const rows = x.items.map(it => ({ it, selects: x.criteria.map(c => el("select", { "aria-label": `${c.label} for: ${it.text}`, "data-c": c.id }, ["", ...(c.options ?? ["Pass", "Fail"])].map(o => el("option", { value: o }, o || "Choose")))) }));
  const result = el("div", { id: "result", "aria-live": "polite" });
  const btn = el("button", { onclick: () => {
    const ratings = {};
    rows.forEach(r => { ratings[r.it.id] = {}; r.selects.forEach(s => { ratings[r.it.id][s.dataset.c] = s.value; }); });
    const r = scoreRate(x, ratings);
    result.replaceChildren(el("p", { class: r.score >= 1 ? "right" : "wrong" }, `${r.right} of ${r.total} match the expert.`),
      ...x.items.map(it => el("div", { class: "card" }, el("p", {}, el("strong", {}, T(it.text))), it.rationale ? el("p", {}, T(it.rationale)) : null,
        el("ul", { class: "plain" }, x.criteria.map(c => { const ok = r.detail[it.id][c.id]; return el("li", {}, el("strong", {}, `${T(c.label)}: ${it.expert[c.id]} `),
          el("span", { class: ok ? "right" : "wrong" }, ok ? "(you matched)" : `(you said ${ratings[it.id][c.id] || "nothing"})`), it.why?.[c.id] ? el("div", { class: "muted" }, T(it.why[c.id])) : null); })),
        it.rewrite ? el("div", { class: "callout good" }, el("strong", {}, "Better: "), T(it.rewrite)) : null)));
    finish(x.id, r.score, true);
  } }, "Score my ratings");
  return el("div", {}, el("h2", {}, T(x.title)), doneTag(x.id), x.scenario ? el("p", {}, T(x.scenario)) : null,
    el("table", { class: "rate" }, el("thead", {}, el("tr", {}, el("th", {}, "Item"), x.criteria.map(c => el("th", {}, T(c.label))))),
      el("tbody", {}, rows.map(r => el("tr", {}, el("td", {}, T(r.it.text)), r.selects.map((s, i) => el("td", { "data-label": T(x.criteria[i].label) }, s)))))), btn, result);
}

function viewItem(id) {
  const it = catalog.get(id);
  if (!it) return notFound();
  switch (it.kind) {
    case "concept": return itemConcept(it);
    case "quest": return itemQuest(it);
    case "lesson": return itemLesson(it);
    case "exercise": return itemExercise(it);
    case "track": return viewTrack(id);
    default: return notFound();
  }
}

// ---------- router ----------
function render() {
  const route = (location.hash.replace(/^#\//, "") || "today").split("/");
  renderChip(); renderNav(route);
  const views = { today: viewToday, quests: viewQuests, tracks: viewTracks, reference: viewReference, badges: viewBadges, settings: viewSettings };
  const v = route[0] === "item" ? viewItem(route[1]) : route[0] === "track" ? viewTrack(route[1]) : (views[route[0]] ?? notFound)();
  const main = document.getElementById("view");
  main.replaceChildren(v);
}
let lastHash = null;
window.addEventListener("hashchange", () => { if (location.hash !== lastHash) { lastHash = location.hash; render(); document.getElementById("view").focus({ preventScroll: true }); scrollTo(0, 0); } });
lastHash = location.hash;
window.addEventListener("seqa:render", render);   // the review build redraws after a suggested edit
render();
