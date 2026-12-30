// A rating exercise as a judge's table: one statement on each card. Stamp it for every question, then turn it over to see
// what the expert said and why. `api` is what main.js lends: el, T, doneTag, finish(id, score, keepView).
import { scoreRate } from "./engine/index.js";
import { icon } from "./art.js";
import { turning } from "./deck.js";

const RANKS = [[0.9, "Head judge"], [0.6, "Sharp judge"], [0, "Judge in training"]];

export function createJudge(api) {
  const { el, T } = api;
  const places = new Map();   // exercise id -> { i: card, marks: { item: { question: stamp } }, over: items turned over }, for this visit

  function view(x) {
    const fresh = () => ({ i: 0, marks: Object.fromEntries(x.items.map(it => [it.id, {}])), over: new Set(), done: false });
    const place = places.get(x.id) ?? fresh(); places.set(x.id, place);
    const total = x.items.length + 2, end = total - 1, options = c => c.options ?? ["Pass", "Fail"];
    const root = el("div", { class: "deck judge" }), label = el("p", { class: "muted where" }), bar = el("div", { class: "segs", "aria-hidden": "true" }, Array.from({ length: total }, () => el("span")));
    const faces = Array.from({ length: total }, (_, i) => el("section", { class: "dcard " + (i && i < end ? "quiz" : i ? "end" : "read"), tabindex: -1, "aria-label": `Card ${i + 1} of ${total}` }));
    const back = el("button", { class: "secondary", onclick: () => go(place.i - 1) }, "Back"), next = el("button", { onclick: () => forward() });
    const itemAt = i => x.items[i - 1], stamped = it => x.criteria.every(c => place.marks[it.id][c.id]), hits = it => x.criteria.filter(c => place.marks[it.id][c.id] === it.expert[c.id]).length;
    let turn = null;

    function go(i, how = i < place.i ? "left" : "right") {
      place.i = Math.max(0, Math.min(end, i)); turn = how; draw(); turn = null;
      faces[place.i].focus({ preventScroll: true }); if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: "start" });
    }
    function forward() {
      const it = place.i && place.i < end ? itemAt(place.i) : null;
      if (it && !place.over.has(it.id)) { if (!stamped(it)) return; place.over.add(it.id); return go(place.i, "over"); }
      go(place.i + 1);
      if (place.i === end && !place.done) { place.done = true; api.finish(x.id, scoreRate(x, place.marks).score, true); }
    }
    function face(i) {
      if (!i) return [el("h3", {}, "You are the judge"), x.scenario ? el("p", {}, T(x.scenario)) : null,
        el("p", {}, `There are ${x.items.length} statements. Stamp each one, then turn it over to see what the expert said.`)];
      if (i === end) {
        const r = scoreRate(x, place.marks);
        return [el("div", { class: "burst" }, x.items.map(it => el("span", { class: hits(it) === x.criteria.length ? "on" : "off" }, icon("star")))),
          el("div", { id: "result", role: "status" }, el("h3", {}, RANKS.find(([min]) => r.score >= min)[1]), el("p", {}, `${r.right} of ${r.total} stamps match the expert.`)),
          el("p", { class: "muted" }, "A star means every stamp on that card matched."),
          el("div", { class: "row" }, el("button", { class: "secondary", onclick: () => { Object.assign(place, fresh()); go(0); } }, "Judge again"))];
      }
      const it = itemAt(i), mine = place.marks[it.id], over = place.over.has(it.id);
      const top = [el("p", { class: "tag" }, `Statement ${i} of ${x.items.length}`), el("p", { class: "statement" }, T(it.text))];
      if (!over) return [top, x.criteria.map(c => el("div", { class: "ask", role: "group", "aria-label": T(c.label) }, el("span", { class: "asklabel" }, T(c.label)),
        el("span", { class: "stamps" + (options(c).length > 3 ? " many" : "") }, options(c).map((o, k) => el("button", { class: `stamp s${options(c).length > 3 ? "any" : k === options(c).length - 1 ? "no" : k ? "mid" : "yes"}`, "aria-pressed": String(mine[c.id] === o), onclick: e => {
          mine[c.id] = o; for (const b of e.currentTarget.parentElement.children) b.setAttribute("aria-pressed", String(b === e.currentTarget)); buttons();
        } }, T(o))))))];
      const n = hits(it);
      return [top, el("p", { class: "verdict " + (n === x.criteria.length ? "right" : "wrong") }, n === x.criteria.length ? "Perfect! Every stamp matches." : `${n} of ${x.criteria.length} match the expert.`),
        el("ul", { class: "plain marks" }, x.criteria.map(c => { const ok = mine[c.id] === it.expert[c.id]; return el("li", {}, el("strong", {}, `${T(c.label)}: ${it.expert[c.id]} `), el("span", { class: ok ? "right" : "wrong" }, ok ? "You matched" : `You said ${mine[c.id]}`), it.why?.[c.id] ? el("div", { class: "muted" }, T(it.why[c.id])) : null); })),
        it.rationale ? el("div", { class: "callout note" }, el("strong", {}, "The expert says: "), T(it.rationale)) : null,
        it.rewrite ? el("div", { class: "callout good" }, el("strong", {}, "Better: "), T(it.rewrite)) : null];
    }
    function buttons() {
      const i = place.i, it = i && i < end ? itemAt(i) : null, over = it && place.over.has(it.id), left = it && !over ? x.criteria.filter(c => !place.marks[it.id][c.id]).length : 0;
      back.disabled = !i; next.hidden = i === end; next.disabled = left > 0;
      next.textContent = !i ? "Take your seat" : left ? `${left} more to stamp` : !over ? "Turn it over" : i === end - 1 ? "See my score" : "Next statement";
    }
    function draw() {
      const at = place.i;
      faces.forEach((f, i) => {
        f.hidden = i !== at; f.replaceChildren(...[face(i)].flat(Infinity).filter(Boolean));
        f.classList.remove("t-left", "t-right", "t-over"); if (turn && i === at) { void f.offsetWidth; f.classList.add("t-" + turn); }
      });
      [...bar.children].forEach((s, i) => { s.className = `${i && i < end ? "quiz" : ""}${i <= at ? " on" : ""}${i === at ? " now" : ""}`; });
      label.textContent = `Card ${at + 1} of ${total}`; buttons();
    }
    turning(root, { next: () => { if (!next.hidden && !next.disabled) forward(); }, back: () => { if (!back.disabled) go(place.i - 1); } });
    root.append(el("div", { class: "deckhead" }, label, bar), ...faces, el("div", { class: "row decknav" }, back, next));
    draw();
    return el("div", {}, el("h2", {}, T(x.title)), api.doneTag(x.id), root);
  }
  /** Called when the page changes: a finished table starts over next time. */
  const leave = () => { for (const [id, p] of places) if (p.done) places.delete(id); };
  return { view, leave };
}
