// SE Quest Academy: minimal UI over the engine. DOM is built with textContent only (no innerHTML).
import {
  COURSES, regionOf, buildCatalog, decodeCompact, encodeCompact, resolveTokens, earnedXp, levelFor, dailyChallenges,
  parseBlocks, parseInline, completeItem, lmsSummary, allBadges, earnedBadges, streakInfo, trackCode, isoToday, createScormStorage, createBrowserStorage, createMemoryStorage, skillBadges
} from "./engine/index.js";
import { createGame } from "./game-ui.js";
import { createSkills } from "./skills.js";
import { createWorkshop } from "./workshop.js";
import { createDeck } from "./deck.js";
import { createJudge } from "./judge.js";
import { createDocuments } from "./documents.js";
import { createProgram } from "./program.js";
import { createDidLinks } from "./did-links.js";

const bundle = window.SEQA_CONTENT;
const config = { ...bundle.config, badges: [...bundle.config.badges, ...skillBadges(bundle.skills, bundle.lessons)] };
const catalog = buildCatalog(bundle, config), didLinks = createDidLinks(bundle.cdrls.dids);
let overlay = window.SEQA_OVERLAY || {};   // program-specific text; held in memory only, never saved by this app

const storage = createScormStorage(window) ?? (() => { try { return createBrowserStorage(window.localStorage); } catch { return createMemoryStorage(); } })();
let state = decodeCompact(storage.load(), bundle.slots);
if (!state.track && bundle.lmsTrack) state = { ...state, track: bundle.lmsTrack };   // a package made for one course starts on it
window.addEventListener("pagehide", () => storage.close?.());

const T = s => resolveTokens(s, overlay);
const today = () => isoToday();

// Builds a real link for an arenaTask, or null if its app has no base URL yet (bundle.arenaApps, from
// data-schema/arena-apps.json) — a missing/unconfigured app degrades to the plain-text instruction
// already shown alongside it, same as before this existed, rather than a broken link. The base URL is
// data, not a literal string in this file, because tools/boundary-check.mjs's B5 rule forbids outside
// hosts in shipped app/engine code; see data-schema/arena-apps.json's own note.
function arenaUrl(arena) {
  const base = bundle.arenaApps?.[arena.app];
  if (!base) return null;
  const url = new URL(base);
  url.searchParams.set("tab", arena.route);
  if (arena.starterPack) url.searchParams.set("starterPack", arena.starterPack);
  for (const [k, v] of Object.entries(arena.routeParams ?? {})) url.searchParams.set(k, v);
  return url.toString();
}
function arenaNotice(arena, label = "Practice in the Workbench: ") {
  const href = arenaUrl(arena);
  return el("div", { class: "notice" }, el("strong", {}, label), T(arena.instruction),
    el("div", { class: "muted" }, `App: ${arena.app}, page: ${bundle.workbenchTabs[arena.route] ?? arena.route}${arena.starterPack ? ", starter pack: " + arena.starterPack : ""}`),
    href ? el("div", { class: "row" }, el("a", { class: "btn", href, target: "_blank", rel: "noopener" }, "Open in the Workbench")) : null);
}

function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, "");
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null) e.append(...(kid.nodeType ? [kid] : didLinks.nodes(tag, String(kid))));
  return didLinks.settle(e);
}
const inline = text => parseInline(T(text)).map(s => s.bold ? el("strong", {}, s.text) : s.text);
const TONES = { good: "Good example", bad: "Weak example", note: "Key point", warn: "Watch out" };
const blocks = list => list.map(b => {
  switch (b.type) {
    case "h": return el("h3", {}, inline(b.text));
    case "ul": case "ol": return el(b.type, {}, b.items.map(i => el("li", {}, inline(i))));
    case "table": return el("div", { class: "scroll" }, el("table", {}, el("thead", {}, el("tr", {}, b.head.map(h => el("th", { scope: "col" }, inline(h))))),
      el("tbody", {}, b.rows.map(r => el("tr", {}, r.map(c => el("td", {}, inline(c))))))));
    case "callout": return el("div", { class: "callout " + b.tone }, el("strong", {}, TONES[b.tone] + ": "), inline(b.text));
    default: return el("p", {}, inline(b.text));
  }
});
const para = text => blocks(parseBlocks(text));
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
  const was = state.done, r = completeItem(state, catalog, config, id, { score, today: today() });
  state = r.state; save();
  const bits = [];
  if (r.xpGained > 0) bits.push(`+${r.xpGained} XP`);
  if (r.levelUp) bits.push(`Level ${r.level.level}: ${r.level.title}`);
  for (const b of r.newBadges) bits.push(`Badge: ${allBadges(catalog, config).find(x => x.id === b)?.title}`);
  if (r.challengeDone) bits.push("Daily challenge done");
  if (keepView) { renderChip(); } else render();   // keepView: leave the result text on screen
  if (was[id] === undefined && catalog.get(id).kind !== "track") game.winCard(id, r, r.newBadges.map(b => allBadges(catalog, config).find(x => x.id === b)?.title), was);
  else toast(bits.length ? bits.join(" · ") : "Done again");
}

// ---------- header and nav ----------
function renderChip() {
  const xp = earnedXp(state, catalog, config), lv = levelFor(xp, config), chip = document.getElementById("chip");
  const bar = el("div", { class: "bar", role: "progressbar", "aria-label": "XP to next level", "aria-valuemin": 0, "aria-valuemax": lv.span || 1, "aria-valuenow": lv.span ? lv.into : 1 }, el("span"));
  bar.firstChild.style.width = (lv.span ? Math.round((lv.into / lv.span) * 100) : 100) + "%";
  chip.replaceChildren(el("span", {}, `Level ${lv.level} ${lv.title}`), bar, el("span", {}, `${xp} XP`));
}
const NAV = [["today", "Today"], ["program", "Program"], ["quests", "Map"], ["tracks", "Tracks"], ["skills", "Skills"], ["reference", "Reference"], ["badges", "Badges"], ["settings", "Settings"]];
function renderNav(route) {
  const section = route[0] === "item" || route[0] === "board" ? "quests" : route[0] === "track" ? "tracks" : route[0] === "skill" ? "skills" : route[0] === "documents" ? "reference" : route[0];
  document.getElementById("nav").replaceChildren(...NAV.map(([k, label]) => el("a", { href: "#/" + k, "aria-current": k === section ? "page" : null }, label)));
  // On a phone the menu is one row that slides: keep the open page in view.
  const nav = document.getElementById("nav"), on = nav.querySelector("[aria-current]");
  if (on && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
}

// ---------- the game ----------
const game = createGame({
  el, T, catalog, state: () => state, update: patch => { state = { ...state, ...patch }; save(); }, finish, render,
  itemLink: id => itemLink(id), doneTag: id => doneTag(id), bestAfterNote: id => bestAfterNote(id)
}, bundle.pkmSetrEvents);

const workshop = createWorkshop({ el, T, tabs: bundle.workbenchTabs, url: (tab, starterPack) => arenaUrl({ app: "se-workbench", route: tab, starterPack }), roles: bundle.roles, state: () => state });
const skills = createSkills({ el, map: bundle.skills, lessons: bundle.lessons, state: () => state, itemLink: id => itemLink(id), doneTag: id => doneTag(id), earned: id => earnedBadges(state, catalog, config).includes(id) });
const deck = createDeck({ skillTag: id => skills.tag(id), work: l => workshop.card(l), el, T, blocks, catalog, passMark: config.passMark, finish, guidance, sources, itemLink: id => itemLink(id), doneTag: id => doneTag(id), bestAfterNote: id => bestAfterNote(id) });
const documents = createDocuments({ el, cdrls: bundle.cdrls, toast, framed: !!window.SEQA_REVIEW }   /* the review host blocks print and downloads */ );
const programPage = createProgram({ el, T, catalog, program: bundle.program, roles: bundle.roles, events: bundle.pkmSetrEvents, state: () => state, update: patch => { state = { ...state, ...patch }; save(); }, render: () => render(), itemLink: id => itemLink(id), doneTag: id => doneTag(id), game });
const judge = createJudge({ el, T, finish, doneTag: id => doneTag(id) });

// ---------- views ----------
const doneTag = id => state.done[id] !== undefined ? el("span", { class: "tag done" }, "Done") : null;
const itemLink = id => { const it = catalog.get(id); return it ? link("#/item/" + id, T(it.title)) : id; };

function viewToday() {
  const iso = today(), s = streakInfo(state, iso), ch = dailyChallenges(iso, catalog);
  const tr = state.track ? catalog.get(state.track) : null, next = tr ? catalog.nextStep(tr, state.done) : null;
  return el("div", {},
    el("h2", {}, "Today"),
    el("div", { class: "card turn" }, game.myPiece(), el("div", {}, el("h3", {}, "Your turn"), el("p", {}, `Your piece is ready. Next stop: ${game.nextBoard().abbr}.`),
      el("div", { class: "row" }, link(game.hrefOf(game.nextBoard()), "Play", "btn big"), link("#/quests", "See the world map"), link("#/program", "See the whole program")))),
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
  // One card per course: the course boards, then PKM review order
  const byCourse = (title, items) => [...COURSES, ...[...bundle.pkmSetrEvents].sort((a, b) => a.sequence - b.sequence)]
    .map(ev => [ev, items.filter(i => regionOf(i, bundle.pkmSetrEvents) === ev.id)]).filter(([, l]) => l.length).map(([ev, l]) => group(`${ev.abbr}: ${title}`, l));
  return el("div", {}, game.viewMap(), el("details", { class: "all" }, el("summary", {}, "Everything as a list"),
    group("Starter quests", catalog.starters),
    byCourse("quests", catalog.list.quest.filter(q => !q.starter)),
    byCourse("lessons", catalog.list.lesson),
    byCourse("exercises and bosses", catalog.list.exercise),
    group("Concepts", catalog.list.concept)));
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
      cap.arena ? arenaNotice(cap.arena) : null,
      state.done[t.id] !== undefined ? el("div", {}, el("p", { class: "right" }, "Capstone done."),
        t.report?.codeEnabled ? el("p", {}, "Track code: ", el("strong", {}, trackCode(t, state.name)), el("span", { class: "muted" }, " (a completion token for the LMS page, not proof)")) : null)
        : el("button", { disabled: !p.stepsComplete, onclick: () => finish(t.id) }, p.stepsComplete ? "Mark capstone done" : `Finish the ${p.total - p.done} remaining step(s) first`)));
}

function viewBadges() {
  const got = new Set(earnedBadges(state, catalog, config));
  return el("div", {}, el("h2", {}, "Badges"), el("div", { class: "card" }, el("ul", { class: "plain" },
    allBadges(catalog, config).map(b => el("li", {}, el("strong", {}, T(b.title)), " ", got.has(b.id) ? el("span", { class: "tag done" }, "Earned") : el("span", { class: "tag" }, "Not yet"), el("div", { class: "muted" }, b.how))))));
}

const docsLink = id => { const e = bundle.cdrls.events.find(x => x.setr === id && x.due); return e ? el("p", {}, link("#/documents/" + e.id, "See the documents due at this review")) : null; };
function viewReference() {
  const events = [...bundle.pkmSetrEvents].sort((a, b) => a.sequence - b.sequence);
  return el("div", {}, el("h2", {}, "Review reference"),
    el("p", { class: "muted" }, "A typical order. Your program's plan decides which reviews apply and when."),
    el("div", { class: "card" }, el("h3", {}, "Documents (CDRLs and DIDs)"), el("p", {}, "See which documents each review needs to start and to finish."),
      el("div", { class: "row" }, link("#/documents", "Documents for each review", "btn"), link("#/documents/report", "Full report"))),
    events.map(ev => {
      const ref = bundle.setrReference.find(r => r.id === ev.id);
      const section = (title, items) => items?.length ? [el("h3", {}, title), el("ul", {}, items.map(i => el("li", {}, inline(i))))] : [];
      return el("div", { class: "card", id: ev.id }, el("h3", {}, `${ev.abbr}: ${ev.name}`),
        ref ? [el("p", {}, inline(ref.purpose)), section("Key questions", ref.keyQuestions), section("Ready to start when", ref.entryCriteria), section("Done when", ref.exitCriteria), section("Documents", ref.artifacts), docsLink(ev.id), sources(ref)].flat()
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
    c.arena ? arenaNotice(c.arena, "Practice: ") : null,
    state.done[c.id] === undefined ? el("button", { onclick: () => finish(c.id) }, "I've got it") : null);
}

function viewItem(id) {
  const it = catalog.get(id);
  if (!it) return notFound();
  switch (it.kind) {
    case "concept": return itemConcept(it);
    case "quest": return game.viewQuest(it);
    case "lesson": return deck.view(it);
    case "exercise": return it.mode === "knockout" ? game.viewBoss(it) : judge.view(it);
    case "track": return viewTrack(id);
    default: return notFound();
  }
}

// ---------- router ----------
function render() {
  const route = (location.hash.replace(/^#\//, "") || "today").split("/");
  renderChip(); renderNav(route);
  const views = { today: viewToday, program: programPage.view, quests: viewQuests, tracks: viewTracks, skills: skills.list, reference: viewReference, badges: viewBadges, settings: viewSettings, documents: () => documents.view(route[1]) };
  const v = route[0] === "item" ? [catalog.get(route[1]) ? game.tracker(route[1]) : null, viewItem(route[1])] : route[0] === "board" ? game.viewBoard(route[1]) ?? notFound() : route[0] === "track" ? viewTrack(route[1]) : route[0] === "skill" ? skills.one(route[1]) ?? notFound() : (views[route[0]] ?? notFound)();
  const main = document.getElementById("view");
  game.closePop(false);
  main.replaceChildren(...[v].flat().filter(Boolean));
}
let lastHash = null;
window.addEventListener("hashchange", () => { if (location.hash !== lastHash) { lastHash = location.hash; deck.leave(); judge.leave(); render(); document.getElementById("view").focus({ preventScroll: true }); scrollTo(0, 0); } });
lastHash = location.hash;
window.addEventListener("seqa:render", render);   // the review build redraws after a suggested edit
render();
