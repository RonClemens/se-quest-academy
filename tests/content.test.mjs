// Checks on the real course content (engine.test.mjs uses a frozen fixture instead).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { loadBundle } from "../tools/build.mjs";
import { lessonCards, wordsOf, buildBoards, boardSteps, boardProgress, hasOpenCore, courseFacts, rolePath, hoursText, buildCatalog, newState, withDone, encodeCompact, decodeCompact, parseBlocks, parseInline, scoreRate, lmsSummary } from "../engine/index.js";

const bundle = loadBundle();
const catalog = buildCatalog(bundle, bundle.config);

test("markdown: blocks and bold", () => {
  assert.deepEqual(parseBlocks("## H\n\na\nb\n\n- x\n- y\n\n1. z\n\n| a | b |\n| 1 | 2 |\n\n> good: yes").map(b => b.type), ["h", "p", "ul", "ol", "table", "callout"]);
  assert.deepEqual(parseInline("a **b** c"), [{ text: "a ", bold: false }, { text: "b", bold: true }, { text: " c", bold: false }]);
  assert.equal(parseBlocks("<img src=x>")[0].text, "<img src=x>");
});

test("lesson text leaves no stray markup, and tables are square", () => {
  for (const l of bundle.lessons) for (const b of parseBlocks(l.body)) {
    if (b.type === "p") assert.doesNotMatch(b.text, /^(#|-|\||>|\d+\. )/, `${l.id}: ${b.text.slice(0, 50)}`);
    if (b.type === "table") for (const r of b.rows) assert.equal(r.length, b.head.length, l.id);
  }
});

test("right answers are not always in the same place", () => {
  const n = [0, 0, 0];
  for (const l of bundle.lessons) for (const q of l.check.questions) n[q.answer[0]]++;
  const total = n.reduce((a, b) => a + b);
  for (const x of n) assert.ok(x / total > 0.2 && x / total < 0.5, n.join("/"));
});

test("lessons come in review order, one course after another", () => {
  const groups = bundle.lessons.map(l => l.group);
  assert.deepEqual(groups.filter((g, i) => g !== groups[i - 1]), ["Base camp", "Size", "Team", "Papers", "Risk", "Plan", "Hands", "Project", "ASR", "SRR", "SFR", "SSR", "PDR", "CDR", "SIR", "TRR", "SVR", "PRR", "PCA", "ISR"]);
});

test("LMS completion: a one-course package completes on its own track only", () => {
  let s = newState();
  const ssr = catalog.get("software-requirements");
  for (const id of [...catalog.trackSteps(ssr), ssr.id]) s = withDone(s, id, 1);
  assert.equal(lmsSummary(s, catalog, "software-requirements").completed, true);
  assert.equal(lmsSummary(s, catalog, "software-requirements").progress, 1);
  assert.equal(lmsSummary(s, catalog, "preliminary-design").completed, false);
  assert.equal(lmsSummary(s, catalog).completed, false);
  assert.ok(lmsSummary(s, catalog).progress < 1);
});

test("every lesson and boss is in a track", () => {
  const inTrack = new Set(bundle.tracks.flatMap(t => t.tiers.flatMap(x => x.steps)));
  for (const d of [...bundle.lessons, ...bundle.exercises]) assert.ok(inTrack.has(d.id), d.id);
});

test("the expert key scores full marks", () => {
  for (const x of bundle.exercises.filter(e => e.mode === "rate-items")) {
    const r = scoreRate(x, Object.fromEntries(x.items.map(i => [i.id, i.expert])));
    assert.equal(r.right, r.total); assert.equal(r.total, x.items.length * x.criteria.length);
  }
});

test("a finished course fits in SCORM 1.2 suspend_data", () => {
  let s = { ...newState(), days: Array.from({ length: 60 }, (_, i) => 20000 + i * 2), name: "N".repeat(40), piece: 5, role: "sustainment", at: bundle.slots.at(-1), track: bundle.slots.at(-1) };   // as full as it gets
  for (const id of bundle.slots) s = withDone(s, id, 0.87);
  const text = encodeCompact(s, bundle.slots);
  assert.ok(text.length < 4096 / 2, String(text.length));   // room for as much again
  assert.deepEqual(decodeCompact(text, bundle.slots), s);
});

test("game boards: every playable item is on exactly one board, and no space is lost", () => {
  const boards = buildBoards(catalog, bundle.pkmSetrEvents), all = boards.flatMap(boardSteps);
  assert.equal(new Set(all).size, all.length);
  for (const k of ["concept", "lesson", "quest", "exercise"]) for (const d of catalog.list[k]) assert.ok(all.includes(d.id), `${d.id} is on no board`);
  assert.deepEqual(boards.filter(b => b.stages.length).map(b => b.abbr), ["Base camp", "Size", "Team", "Papers", "Risk", "Plan", "Hands", "Project", "ASR", "SRR", "SFR", "SSR", "PDR", "CDR", "SIR", "TRR", "SVR", "PRR", "PCA", "ISR"].map(a => boards.find(b => b.abbr.startsWith(a)).abbr));
  assert.deepEqual(boards.map(b => b.capstone).filter(Boolean), ["start-here", "big-jobs-small-jobs", "working-as-one-team", "engineering-the-documentation", "risk-and-choices", "plan-and-measure", "into-good-hands", "one-project", "find-the-need", "system-requirements-review", "system-functional-review", "software-requirements", "preliminary-design", "build-and-join", "design-to-evidence", "production-and-service"]);
});

test("lesson cards: no text is lost, and no card is a wall of text", () => {
  for (const l of bundle.lessons) {
    const cards = lessonCards(l.body), text = bs => bs.filter(b => b.type !== "h");
    assert.deepEqual(text(cards.flatMap(c => c.blocks)), text(parseBlocks(l.body)), l.id);
    for (const c of cards) { assert.ok(text(c.blocks).length, l.id + ": a card with only a heading"); const n = text(c.blocks).filter(b => !(b.rows?.length > 6)).reduce((a, b) => a + wordsOf(b), 0); assert.ok(n <= 125, `${l.id}: a card of ${n} words`); }
  }
});

test("Engineering the Documentation: the lessons use the shared purposes word for word, cover every document, and count right", () => {
  const P = JSON.parse(fs.readFileSync(new URL("../data-schema/vendored/se-workbench/cdrl-purposes.json", import.meta.url), "utf8")).cdrls, lessons = bundle.lessons.filter(l => l.group === "Papers"), text = lessons.map(l => l.body).join("\n");
  const rows = lessons.flatMap(l => parseBlocks(l.body)).filter(b => b.type === "table" && b.head[1] === "What it is for").flatMap(b => b.rows);
  assert.equal(rows.length, Object.keys(P).length);
  for (const p of Object.values(P)) assert.ok(rows.some(r => r[0].startsWith(`**${p.name}**`) && r[1] === p.purpose && r[2] === p.why_here), p.name);
  const reach = id => bundle.cdrls.rows.find(r => r.id === id).reach;
  assert.ok(text.includes(`**${reach("SSS")}** of the other ${Object.keys(P).length - 1}`));
  for (const [name, id] of [["System specification", "SSS"], ["Interface requirements", "IRS"], ["System design description", "SSDD"], ["Software requirements", "SRS"], ["Software design", "SDD"]]) assert.ok(text.includes(`| ${name} | ${reach(id)} |`), name);
});

test("the program map: every role has a whole path, and the hours add up from the lessons", () => {
  const P = bundle.program, every = [P.start, ...P.order], none = newState().done;
  assert.deepEqual([...every].sort(), bundle.tracks.map(t => t.id).sort());
  for (const r of bundle.roles) {
    const p = rolePath(catalog, P, r.id, none);
    assert.deepEqual(p.courses.map(c => c.id), every, r.id);
    assert.equal(p.next, catalog.trackSteps(catalog.get(P.start))[0]);
    for (const c of p.courses) assert.equal(c.total, (c.full ? catalog.trackSteps(c.track) : P.basics[c.id]).length);
  }
  assert.equal(rolePath(catalog, P, "nobody", none), null);
  assert.equal(every.reduce((n, id) => n + courseFacts(catalog, P, id, none).minutes, 0), bundle.lessons.reduce((n, l) => n + l.minutes, 0));   // no lesson is in two courses or in none
  assert.deepEqual([[45, "45 minutes"], [60, "1 hour"], [69, "1 hour"], [95, "1.5 hours"]].map(([m]) => hoursText(m)), ["45 minutes", "1 hour", "1 hour", "1.5 hours"]);
});

test("base camp: the idea cards are extra, and never hold anyone there", () => {
  const base = buildBoards(catalog, bundle.pkmSetrEvents)[0], extra = base.stages.at(-1);
  assert.ok(extra.extra && extra.steps.length === catalog.list.concept.length);
  const done = Object.fromEntries(base.stages.filter(s => !s.extra).flatMap(s => s.steps).map(s => [s, 1]));
  assert.equal(hasOpenCore(base, done), false); assert.equal(boardProgress(base, done).cleared, true); assert.equal(hasOpenCore(base, {}), true);
});
