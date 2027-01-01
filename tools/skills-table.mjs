#!/usr/bin/env node
// Writes docs/SKILL-TAGS.md: every lesson and its skill, in one table for a person to check. Run it after changing the tags.
//   node tools/skills-table.mjs          (tests/skills.test.mjs fails when the page is out of date)
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadBundle } from "./build.mjs";
import { skillList, skillsOf } from "../engine/index.js";

export function table(b = loadBundle()) {
  const m = b.skills, all = skillList(m, b.lessons), loose = new Set(m.loose), row = l => { const [a, c] = skillsOf(m, l.id); return `| ${l.group} | ${l.title.replaceAll("|", "/")} | ${a.name} | ${c?.name ?? ""} | \`${l.id}\` |`; };
  const head = "| Course | Lesson | Main skill | Second skill | Id |\n|---|---|---|---|---|";
  return `# Which skill does each lesson teach?

Made by \`tools/skills-table.mjs\` from \`reference/competencies/incose-secf.json\`. Change the tags there, not here.

**Draft.** The tags were chosen by hand. The owner set the "Every role" lessons to Team Dynamics. Nobody has checked the others one by one yet. The skill names come from the ${m.framework}. ${m.note}

## Check these first: ${loose.size} loose fits

${head}
${b.lessons.filter(l => loose.has(l.id)).map(row).join("\n")}

## How well is each skill covered?

"Teaches" counts the lessons where it is the main skill. A badge needs three.

| Group | Skill | Teaches | Touches on | Badge |
|---|---|---|---|---|
${all.map(s => `| ${m.groups.find(g => g.id === s.group).name} | ${s.name} | ${s.main.length || "**none**"} | ${s.touches.length} | ${s.badge ? "Yes" : "No"} |`).join("\n")}

## Every lesson

${head}
${b.lessons.map(row).join("\n")}
`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeFileSync(new URL("../docs/SKILL-TAGS.md", import.meta.url), table()); console.log("wrote docs/SKILL-TAGS.md"); }
