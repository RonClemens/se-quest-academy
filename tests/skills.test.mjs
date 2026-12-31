import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadBundle } from "../tools/build.mjs";
import { table } from "../tools/skills-table.mjs";
import { skillList, skillBadges, skillsOf, findSkills, BADGE_MIN, buildCatalog, earnedBadges, newState, withDone } from "../engine/index.js";

const b = loadBundle(), map = b.skills, all = skillList(map, b.lessons), names = q => findSkills(all, map.groups, q).map(s => s.name);

test("every lesson has one main skill, and is counted once", () => {
  assert.equal(all.reduce((n, s) => n + s.main.length, 0), b.lessons.length);
  for (const l of b.lessons) assert.ok(skillsOf(map, l.id)[0].name, l.id);
});
test("36 skills in five groups", () => { assert.equal(map.competencies.length, 36); assert.deepEqual(map.groups.map(g => map.competencies.filter(c => c.group === g.id).length), [6, 9, 9, 8, 4]); });
test("people can find a skill by the usual words", () => {
  assert.deepEqual(names("functional decomposition"), ["System Architecting"]); assert.deepEqual(names("requirements management"), ["Requirements Definition"]);
  assert.deepEqual(names("ICD"), ["Interfaces"]); assert.deepEqual(names("trade study"), ["Decision Management"]); assert.deepEqual(names("zzz"), []); assert.equal(names("  ").length, 36);
});
test("a badge says Explored, needs enough lessons, and comes with the last one", () => {
  const badges = skillBadges(map, b.lessons), config = { ...b.config, badges }, catalog = buildCatalog(b, config), one = badges.find(x => x.id === "skill-requirements-definition");
  assert.ok(badges.every(x => x.title.startsWith("Explored: ") && x.rule.ids.length >= BADGE_MIN));
  let s = newState(); for (const id of one.rule.ids.slice(1)) s = withDone(s, id, 1);
  assert.ok(!earnedBadges(s, catalog, config).includes(one.id)); assert.ok(earnedBadges(withDone(s, one.rule.ids[0], 1), catalog, config).includes(one.id));
});
test("project chapters come after the lessons they build on", () => { const g = all.find(s => s.id === "system-architecting").main.map(l => l.group); assert.equal(g[0], "SFR"); assert.equal(g.at(-1), "Project"); });
test("the table for checking the tags is up to date", () => assert.equal(readFileSync(new URL("../docs/SKILL-TAGS.md", import.meta.url), "utf8"), table()));
