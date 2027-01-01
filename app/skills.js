// The Skills pages: every competency with its lessons, and the small tag on a lesson. Rules live in engine/skills.js.
import { skillList, skillsOf, findSkills } from "./engine/index.js";

export function createSkills({ el, map, lessons, state, itemLink, doneTag, earned }) {
  const href = id => "#/skill/" + id, count = n => `${n} lesson${n === 1 ? "" : "s"}`;
  const meter = s => { const f = el("span", { class: "fill" }); f.style.width = `${s.main.length ? Math.round(s.done / s.main.length * 100) : 0}%`; return el("span", { class: "mini" }, f); };
  const note = () => el("p", { class: "muted" }, `The names come from the ${map.framework}. ${map.note}`);
  let query = "";

  function tag(lessonId) {
    const [main, second] = skillsOf(map, lessonId);
    return main ? el("p", { class: "skilltag" }, "Skill: ", el("a", { href: href(main.id) }, main.name), second ? [" and ", el("a", { href: href(second.id) }, second.name)] : null) : null;
  }

  function row(s) {
    const n = s.main.length;
    return el("li", { "data-skill": s.id }, el("a", { href: href(s.id) }, s.name), " ", earned("skill-" + s.id) ? el("span", { class: "tag done" }, "Explored") : n ? null : el("span", { class: "tag gap" }, "No lessons yet"),
      el("div", {}, s.plain), n ? el("div", { class: "prog" }, meter(s), el("span", { class: "muted" }, `${s.done} of ${count(n)}`)) : null,
      !n && s.touches.length ? el("div", { class: "muted" }, `${count(s.touches.length)} touch${s.touches.length === 1 ? "es" : ""} on it`) : null);
  }

  function list() {
    const all = skillList(map, lessons, state().done), box = el("div", { class: "skills" }), told = el("p", { class: "muted", role: "status" });
    const draw = () => {
      const hit = findSkills(all, map.groups, query);
      told.textContent = query.trim() ? (hit.length ? `${hit.length} of ${all.length} skills` : "No skill matches. Try a shorter word.") : "";
      box.replaceChildren(...map.groups.filter(g => hit.some(s => s.group === g.id)).map(g => el("div", { class: "card" }, el("h3", {}, g.name), el("p", { class: "muted" }, g.plain), el("ul", { class: "plain" }, hit.filter(s => s.group === g.id).map(row)))));
    };
    const find = el("input", { type: "search", id: "skillfind", placeholder: "Try: traceability, ICD, trade study", oninput: e => { query = e.target.value; draw(); } }); find.value = query; draw();
    const none = all.filter(s => !s.main.length).length;
    return el("div", { class: "skillpage" }, el("h2", {}, "Skills"), el("p", {}, "The same skill comes back at many reviews. Pick one, and follow it from start to finish."),
      el("p", {}, el("label", { for: "skillfind" }, "Find a skill"), find), told, box, el("p", { class: "muted" }, `${none} of the ${all.length} skills have no lesson of their own yet.`), note());
  }

  function one(id) {
    const s = skillList(map, lessons, state().done).find(x => x.id === id); if (!s) return null;
    const rows = ls => el("ol", { class: "skillpath" }, ls.map(l => el("li", {}, el("span", { class: "tag" }, l.group), " ", itemLink(l.id), " ", doneTag(l.id)))), n = s.main.length;
    return el("div", { class: "skillpage" }, el("p", {}, el("a", { href: "#/skills" }, "All skills")), el("h2", {}, s.name), el("p", {}, s.plain),
      el("p", { class: "muted" }, `Group: ${map.groups.find(g => g.id === s.group).name}. Also called, or part of it: ${s.also.join(", ")}.`),
      el("div", { class: "card" }, el("h3", {}, "Lessons that teach it"), n ? [el("div", { class: "prog" }, meter(s), el("span", { class: "muted" }, `${s.done} of ${count(n)}`)),
        s.next ? el("div", { class: "row" }, el("a", { class: "btn", href: "#/item/" + s.next }, s.done ? "Keep going" : "Start")) : null, rows(s.main)] : el("p", {}, "None yet. This is a gap in the program.")),
      s.touches.length ? el("div", { class: "card" }, el("h3", {}, "Lessons that touch on it"), rows(s.touches)) : null,
      s.badge ? el("p", {}, earned("skill-" + s.id) ? "You earned the badge. " : `Finish all ${n} to earn the badge "Explored: ${s.name}". `, "It means that you know what the skill is. Doing it on a real job, with someone to guide you, is how you get good at it.") : n ? el("p", { class: "muted" }, "There are too few lessons for a badge yet.") : null, note());
  }
  return { tag, list, one };
}
