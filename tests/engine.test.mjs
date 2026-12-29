import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildCatalog, newState, withDone, encodeCompact, decodeCompact, resolveTokens, findTokens, scoreCheck, scoreRate,
  lessonCards, parseBlocks, buildBoards, boardSteps, boardProgress, nextSpace, pieceAt, rollPath, earnedXp, levelFor, dailyChallenges, completeItem, earnedBadges, trackCode, dayNumber, currentStreak, bestStreak, streakInfo
} from "../engine/index.js";

const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
// A small frozen bundle, so engine tests do not change when course content does.
const bundle = { ...read("./fixtures/bundle.json"), config: read("../engine/config.json") };
const config = bundle.config;
const catalog = buildCatalog(bundle, config);

test("tokens: fallback without overlay, overlay value with it", () => {
  const t = "Ask {{pdkm:Role.LSE.name|the Lead Systems Engineer}} first.";
  assert.equal(resolveTokens(t, {}), "Ask the Lead Systems Engineer first.");
  assert.equal(resolveTokens(t, { "Role.LSE.name": "R. Role" }), "Ask R. Role first.");
  assert.equal(resolveTokens("x {{pdkm:A.b}}", {}), "x [program-specific]");
  assert.deepEqual(findTokens("{{pdkm:A.b}} {{pdkm:C.d|ok}}"), [{ key: "A.b", hasFallback: false }, { key: "C.d", hasFallback: true }]);
});

test("catalog: indexes every kind and slot registry covers every trackable id", () => {
  assert.ok(catalog.get("ssr-intro"));
  for (const k of ["concept", "lesson", "quest", "exercise", "track"]) for (const d of catalog.list[k]) assert.ok(bundle.slots.includes(d.id), d.id);
});

test("bestAfter lists unfinished prerequisites and never blocks", () => {
  assert.deepEqual(catalog.bestAfter("ssr-purpose", {}), ["requirements-traceability"]);
  assert.deepEqual(catalog.bestAfter("ssr-purpose", { "requirements-traceability": 1 }), []);
  assert.deepEqual(catalog.bestAfter("ssr-intro", {}), ["requirements-traceability"]);
});

test("compact encoding round-trips and stays small", () => {
  let s = newState();
  s = withDone(s, "find-your-way", 1);
  s = withDone(s, "rate-a-software-requirement", 0.5);
  s = { ...s, days: [100, 101], track: "software-requirements", name: "Ada" };
  const str = encodeCompact(s, bundle.slots);
  assert.deepEqual(decodeCompact(str, bundle.slots), s);
  assert.ok(str.length < 200);
  // 600 items, all done, 60 days: well under the SCORM 1.2 limit
  const slots = Array.from({ length: 600 }, (_, i) => "item-" + i);
  const big = { ...newState(), done: Object.fromEntries(slots.map(i => [i, 1])), days: Array.from({ length: 60 }, (_, i) => 1000 + i) };
  assert.ok(encodeCompact(big, slots).length < 4096);
  assert.deepEqual(decodeCompact('{"v":1,"d":"07","s":[[1,40],[2,0]]}', ["a", "b", "c"]).done, { a: 1, b: 0.4, c: 0 }, "a save in the older form still loads");
  assert.deepEqual(decodeCompact(encodeCompact({ ...newState(), done: { c: 0, a: 1, b: 0.05 } }, ["a", "b", "c"]), ["a", "b", "c"]).done, { a: 1, b: 0.05, c: 0 });
  assert.deepEqual(decodeCompact("not json", slots), newState());
  assert.deepEqual(decodeCompact(null, slots), newState());
});

test("append-only slots: an id added later does not move earlier ids", () => {
  const slots = ["a", "b", "c"];
  const s = { ...newState(), done: { a: 1, c: 1 } };
  const str = encodeCompact(s, slots);
  assert.deepEqual(decodeCompact(str, [...slots, "d"]).done, { a: 1, c: 1 });
});

test("scoring: checks and rate-items", () => {
  const qs = catalog.get("ssr-intro").check.questions;
  assert.equal(scoreCheck(qs, [[0]]).pass, true);
  assert.equal(scoreCheck(qs, [[1]]).pass, false);
  assert.equal(scoreCheck(qs, []).score, 0);
  const ex = catalog.get("rate-a-software-requirement");
  assert.equal(scoreRate(ex, { "item-1": { testable: "Fail", "no-design": "Pass" } }).score, 1);
  assert.equal(scoreRate(ex, { "item-1": { testable: "Pass", "no-design": "Pass" } }).score, 0.5);
  assert.equal(scoreRate(ex, {}).score, 0);
});

test("xp, levels and exercise score weighting", () => {
  assert.equal(earnedXp(newState(), catalog, config), 0);
  const s = withDone(newState(), "rate-a-software-requirement", 0.5);
  assert.equal(earnedXp(s, catalog, config), 15);
  assert.equal(levelFor(0, config).level, 1);
  assert.equal(levelFor(50, config).level, 2);
  assert.equal(levelFor(99999, config).level, 10);
  assert.equal(levelFor(99999, config).next, null);
});

test("daily challenges are deterministic per date and independent of progress", () => {
  const a = dailyChallenges("2026-12-25", catalog), b = dailyChallenges("2026-12-25", catalog);
  assert.deepEqual(a, b);
  assert.ok(a.length >= 1);
});

test("streaks", () => {
  assert.equal(currentStreak([5, 6, 7], 7), 3);
  assert.equal(currentStreak([5, 6, 7], 8), 3);
  assert.equal(currentStreak([5, 6, 7], 9), 0);
  assert.equal(bestStreak([1, 2, 4, 5, 6, 9]), 3);
  assert.equal(dayNumber("2020-01-02") - dayNumber("2020-01-01"), 1);
});

test("completeItem: xp, badges, level and challenge day", () => {
  const today = "2026-12-25";
  const ch = dailyChallenges(today, catalog)[0];
  const r = completeItem(newState(), catalog, config, ch.id, { score: 1, today });
  assert.ok(r.xpGained > 0);
  assert.ok(r.newBadges.includes("first-step"));
  assert.equal(r.challengeDone, true);
  assert.equal(streakInfo(r.state, today).current, 1);
  const again = completeItem(r.state, catalog, config, ch.id, { score: 1, today });
  assert.equal(again.xpGained, 0, "re-completing earns nothing");
  assert.equal(again.newBadges.length, 0);
});

test("track badge needs every step and the capstone", () => {
  const t = catalog.get("software-requirements");
  let s = newState();
  for (const id of catalog.trackSteps(t)) s = withDone(s, id, 1);
  assert.equal(earnedBadges(s, catalog, config).includes("track-software-requirements"), false);
  s = withDone(s, t.id, 1);
  assert.equal(earnedBadges(s, catalog, config).includes("track-software-requirements"), true);
  assert.match(trackCode(t, "Ada"), /^TRK-[0-9A-Z]{4}-[0-9A-Z]{3}$/);
});

test("regression: an exercise finished with score 0 still counts as done everywhere", () => {
  const t = catalog.get("software-requirements");
  let s = newState();
  for (const id of catalog.trackSteps(t)) s = withDone(s, id, id === "rate-a-software-requirement" ? 0 : 1);
  assert.equal(catalog.trackProgress(t, s.done).stepsComplete, true);
  assert.equal(catalog.nextStep(t, s.done), null);
  assert.equal(catalog.bestAfter("rate-a-software-requirement", s.done).length, 0);
  assert.equal(earnedXp(withDone(newState(), "rate-a-software-requirement", 0), catalog, config), 0);
});

test("progress: the playing piece and where it stands are saved, and bad values are dropped", () => {
  const s = { ...newState(), piece: 3, at: "ssr-intro" }, back = decodeCompact(encodeCompact(s, bundle.slots), bundle.slots);
  assert.equal(back.piece, 3); assert.equal(back.at, "ssr-intro");
  const bad = decodeCompact('{"v":1,"d":"","p":99,"w":9999}', bundle.slots); assert.equal(bad.piece, 0); assert.equal(bad.at, null);
});

test("board: a roll moves over open spaces, stays in the stage and goes round", () => {
  const b = { stages: [{ name: "One", steps: ["a", "b", "c", "d"] }, { name: "Two", steps: ["e"] }] };
  assert.deepEqual(rollPath(b, { done: {}, at: null }, 2), ["a", "b"]);
  assert.deepEqual(rollPath(b, { done: { b: 0 }, at: "a" }, 3), ["c", "d", "a"]);
  assert.deepEqual(rollPath(b, { done: { a: 1, b: 1, c: 1, d: 1 }, at: "d" }, 6), Array(6).fill("e"));
  assert.deepEqual(rollPath(b, { done: { a: 1, b: 1, c: 1, d: 1, e: 1 }, at: "d" }, 6), []);
  assert.equal(nextSpace(b, { a: 0 }), "b"); assert.equal(pieceAt(b, { done: {}, at: "zzz" }), "a"); assert.equal(boardProgress(b, { a: 0 }).done, 1);
});

test("lesson cards: headings start cards, long sections go on, and a lead-in stays with its list", () => {
  const w = n => Array(n).fill("word").join(" ");
  const c = lessonCards(`Intro.\n\n## One\n\n${w(50)}\n\n${w(40)}\n\n## Two\n\n${w(60)}\n\nThese matter:\n\n- ${w(10)}\n- ${w(10)}`);
  assert.deepEqual(c.map(k => k.blocks.map(b => b.type).join()), ["p", "h,p", "h,p", "h,p", "h,p,ul"]);
  assert.equal(c[2].blocks[0].text, "One"); assert.deepEqual(lessonCards(""), []);
});
