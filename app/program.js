// The Program page: the whole life cycle on one page, and a path for each role. Rules live in engine/program.js, words in reference/program/program-map.json.
import { courseFacts, rolePath, hoursText } from "./engine/index.js";

export function createProgram({ el, T, catalog, program, roles, events, state, update, render, itemLink, doneTag, game }) {
  const meter = (n, of) => { const f = el("span", { class: "fill" }); f.style.width = `${of ? Math.round(n / of * 100) : 0}%`; return el("span", { class: "mini" }, f); };
  const track = id => el("a", { href: "#/track/" + id }, T(catalog.get(id).title));
  const facts = id => courseFacts(catalog, program, id, state().done);
  const count = f => el("span", { class: "muted" }, `${f.done} of ${f.total} steps`);
  const later = p => el("li", { class: "later" }, el("span", { class: "tag" }, "Coming later"), " ", el("strong", {}, p.title), el("div", { class: "muted" }, p.about));
  const course = id => { const f = facts(id); return el("li", {}, track(id), el("div", { class: "prog" }, meter(f.done, f.total), count(f), el("span", { class: "muted" }, `about ${hoursText(f.minutes)} of lessons`))); };

  function start() {
    const f = facts(program.start);
    return el("div", { class: "card first" }, el("h3", {}, "Everyone starts here"), el("p", {}, track(program.start)), el("p", {}, `The whole life cycle in one trip. About ${hoursText(f.minutes)} of lessons, then a few games.`),
      el("div", { class: "prog" }, meter(f.done, f.total), count(f)), el("div", { class: "row" }, f.next ? el("a", { class: "btn", href: "#/item/" + f.next }, f.done ? "Keep going" : "Start") : el("span", { class: "tag done" }, "Done")));
  }

  function pathCard() {
    const p = state().role && rolePath(catalog, program, state().role, state().done), role = p && roles.find(r => r.id === p.id);
    return el("div", { class: "card", id: "path" }, el("h3", {}, "Pick your role"), el("p", {}, "See which courses to take all the way, and which ones just need a look. You can change it at any time."),
      el("div", { class: "row roles", role: "group", "aria-label": "Your role" }, roles.map(r => el("button", { class: "secondary", "data-role": r.id, "aria-pressed": String(r.id === p?.id), onclick: () => { update({ role: r.id }); render(); document.querySelector(`[data-role="${r.id}"]`)?.focus({ preventScroll: true }); } }, r.title))),
      p ? [el("h3", { class: "rolename" }, role.title), el("p", {}, role.who), el("p", {}, el("strong", {}, "Your path: "), p.why),
        el("p", { class: "muted" }, `About ${hoursText(p.minutes)} of lessons. ${p.done} of ${p.total} steps done.`),
        el("div", { class: "row" }, p.next ? el("a", { class: "btn", href: "#/item/" + p.next }, "Next on my path") : el("span", { class: "tag done" }, "Path complete")),
        el("ol", { class: "path" }, p.courses.map(c => el("li", { class: c.done === c.total ? "ok" : "" }, track(c.id), " ", el("span", { class: "tag " + (c.full ? "whole" : "look") }, c.full ? "Take it all" : "Just a look"),
          c.full ? el("div", { class: "prog" }, meter(c.done, c.total), count(c), el("span", { class: "muted" }, `about ${hoursText(c.minutes)}`))
            : el("ul", {}, c.steps.map(s => el("li", {}, itemLink(s), " ", doneTag(s)))))))] : null);
  }

  function stage(s, n) {
    const review = id => { const e = events.find(x => x.id === id), open = game.boards.find(b => b.id === id)?.stages.length > 0;
      return el("li", {}, open ? el("a", { class: "btn secondary", href: "#/board/" + id, title: e.name, "aria-label": `${e.abbr}: ${e.name}` }, e.abbr) : el("span", { class: "soon", title: e.name + ", coming later" }, e.abbr, el("small", {}, "later"))); };
    return el("li", { class: "card" }, el("h3", {}, `${n + 1}. ${s.name}`), el("p", { class: "bigq" }, s.question), el("p", {}, el("strong", {}, "You come out with: "), s.make),
      el("p", {}, el("strong", {}, s.reviews.length > 1 ? "Reviews:" : "Review:")), el("ul", { class: "gates" }, s.reviews.map(review)),
      el("p", {}, el("strong", {}, "Courses:")), el("ul", { class: "plain" }, s.courses.map(course), s.planned.map(later)), el("p", { class: "muted" }, "Official phase: " + s.phase));
  }

  function view() {
    const all = [program.start, ...program.order].map(facts), sum = k => all.reduce((n, f) => n + f[k], 0);
    return el("div", { class: "program" }, el("h2", {}, "The program"), el("p", {}, program.title + `. Five stages, ${all.length} courses, and about ${hoursText(sum("minutes"))} of lessons so far. Games and final challenges take longer.`),
      el("div", { class: "prog" }, meter(sum("done"), sum("total")), count({ done: sum("done"), total: sum("total") })), start(), pathCard(),
      el("h2", {}, "The five stages"), el("p", {}, "This is a typical order for a big defense system. Your program's plan and your contract decide which steps you follow."), el("ol", { class: "stages" }, program.stages.map(stage)),
      el("div", { class: "card" }, el("h3", {}, "All along the road"), el("p", {}, "These help in every stage."), el("ul", { class: "plain" }, program.always.courses.map(course), program.always.planned.map(later))));
  }
  return { view };
}
