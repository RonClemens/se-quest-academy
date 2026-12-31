// Skills: which lessons teach which competency. Pure functions over reference/competencies/incose-secf.json.
import { PROJECT } from "./board.js";

/** A badge needs at least this many lessons with the skill as their main one. Fewer would say too much. */
export const BADGE_MIN = 3;

/** One entry for each skill, in list order: its main lessons, the lessons that also touch it, and how many are done. Lessons keep the order they come in, but the project chapters go last: they use what the others teach. */
export function skillList(map, given, done = {}) {
  const project = l => l.group === PROJECT.abbr, lessons = [...given.filter(l => !project(l)), ...given.filter(project)];
  return map.competencies.map(c => {
    const at = n => lessons.filter(l => map.lessons[l.id]?.[n] === c.id), main = at(0), also = at(1);
    return { ...c, main, touches: also, done: main.filter(l => done[l.id] !== undefined).length, next: main.find(l => done[l.id] === undefined)?.id ?? null, badge: main.length >= BADGE_MIN };
  });
}
export const skillsOf = (map, lessonId) => (map.lessons[lessonId] ?? []).map(id => map.competencies.find(c => c.id === id));

/** "Explored" and no more: lessons can start a skill. Doing the work, and being assessed, is what proves it. */
export const skillBadges = (map, lessons) => skillList(map, lessons).filter(s => s.badge).map(s => ({
  id: "skill-" + s.id, title: "Explored: " + s.name, how: `Finish the ${s.main.length} lessons that teach this skill.`, rule: { type: "all-of", ids: s.main.map(l => l.id) }
}));

/** Every word must be in the name, our line, the group or the usual terms. */
export function findSkills(skills, groups, text) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return skills.filter(s => { const hay = [s.name, s.plain, groups.find(g => g.id === s.group).name, ...s.also].join(" ").toLowerCase(); return words.every(w => hay.includes(w)); });
}
