// A lesson as a deck of cards: a few short reading cards, then one quiz question on each card. A question card turns over
// to show if the answer was right, and why. `api` is what main.js lends: el, T, blocks, link, itemLink, doneTag, bestAfterNote,
// guidance, sources, catalog, passMark, finish(id, score, keepView).
import { lessonCards, scoreCheck } from "./engine/index.js";
import { icon } from "./art.js";

const LONG_TABLE = 6;   // a table with more rows than this becomes tiles to turn over

/** Arrow keys and swipes turn the cards. A swipe that scrolls a wide table is left alone. */
export function turning(root, { next, back }) {
  root.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { e.preventDefault(); next(); } else if (e.key === "ArrowLeft") { e.preventDefault(); back(); }
  });
  let from = null;
  root.addEventListener("touchstart", e => { const s = e.target.closest(".scroll"); from = e.touches.length === 1 && !(s && s.scrollWidth > s.clientWidth) ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  root.addEventListener("touchend", e => {
    if (!from) return; const dx = e.changedTouches[0].clientX - from[0], dy = e.changedTouches[0].clientY - from[1]; from = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 2) return;
    if (dx < 0) next(); else back();
  }, { passive: true });
}

export function createDeck(api) {
  const { el, T } = api;
  const places = new Map();   // lesson id -> { i: card, done, ans: [choice or undefined], tiles: open tiles }, for this visit
  let whole = false, turn = null;

  function tiles(table, open) {
    return el("div", { class: "tiles" }, table.rows.map((r, n) => {
      const back = el("span", { class: "back" }, table.head.slice(1).map((h, k) => el("span", { class: "cell" }, table.head.length > 2 ? el("strong", {}, T(h) + ": ") : null, T(r[k + 1]).replace(/\*\*/g, ""))));
      const t = el("button", { class: "flip", "aria-expanded": String(open.has(n)), onclick: () => { open.has(n) ? open.delete(n) : open.add(n); t.setAttribute("aria-expanded", String(open.has(n))); } }, el("strong", {}, T(r[0]).replace(/\*\*/g, "")), back);
      // A link cannot sit inside a button, so a card's DID numbers go under it once it is turned over
      const dids = [...new Set(r.slice(1).join(" ").match(/DI-[A-Z]{4}-\d{5}[A-Z]?/g) ?? [])];
      return dids.length ? el("div", {}, t, el("p", { class: "tile-did" }, "Read the DID: " + dids.join(", "))) : t;
    }));
  }
  const show = (blocks, open) => blocks.flatMap(b => b.type === "table" && b.rows.length > LONG_TABLE ? [el("p", { class: "muted" }, "Tap a card to turn it over."), tiles(b, open)] : api.blocks([b]));

  function view(l) {
    const place = places.get(l.id) ?? { i: 0, ans: [], tiles: new Set() }; places.set(l.id, place);
    const qs = l.check?.questions ?? [], read = lessonCards(l.body).map(c => ({ kind: "read", ...c }));
    if (!read.length) read.push({ kind: "read", blocks: [] });
    if (l.guidance) read.push({ kind: "guide" });
    if (l.work) read.push({ kind: "work" });
    const quiz = qs.map((q, n) => ({ kind: "quiz", q, n })), cards = [...read, ...quiz, { kind: "end" }], end = cards.length - 1;
    place.i = Math.min(place.i, end);
    const extra = l.steps.filter(s => s.ref && s.ref !== l.id && api.catalog.get(s.ref));
    const root = el("div", { class: "deck" }), label = el("p", { class: "muted where" }), bar = el("div", { class: "segs", "aria-hidden": "true" }, cards.map(c => el("span", { class: c.kind })));
    const faces = cards.map((c, i) => el("section", { class: "dcard " + c.kind, tabindex: -1, "aria-label": `Card ${i + 1} of ${cards.length}` }));
    const back = el("button", { class: "secondary", onclick: () => go(place.i - 1) }, "Back"), next = el("button", { onclick: () => forward() }, "Next");
    const skip = el("button", { class: "secondary", onclick: () => go(read.length) }, "Skip to the quiz");
    const mode = el("button", { class: "linky", onclick: () => { whole = !whole; draw(); } });

    const result = () => scoreCheck(qs, qs.map((_, n) => place.ans[n] === undefined ? [] : [place.ans[n]]), l.check?.passMark ?? api.passMark);
    const open = () => quiz.find(c => place.ans[c.n] === undefined);
    const inQuiz = () => cards[place.i].kind === "quiz";
    function go(i, how = i < place.i ? "left" : "right") {
      place.i = Math.max(0, Math.min(end, i)); turn = how; draw(); turn = null;
      const f = faces[place.i]; f.focus({ preventScroll: true });
      if (whole || root.getBoundingClientRect().top < 0) (whole ? f : root).scrollIntoView({ block: "start" });
    }
    /** From a reading card to the next card; from a question to the next open question, then to the end. */
    function forward() {
      if (!inQuiz()) return go(place.i + 1);
      const o = open(); if (o) return go(cards.indexOf(o));
      place.done = true; go(end); const r = result(); if (r.pass) api.finish(l.id, r.score, true);
    }
    function face(c, i) {
      if (c.kind === "read") return [i ? null : [l.minutes ? el("p", { class: "muted" }, `${l.minutes} min`) : null, api.bestAfterNote(l.id)], show(c.blocks, place.tiles)];
      if (c.kind === "guide") return api.guidance(l);
      if (c.kind === "work") return api.work(l);
      if (c.kind === "quiz") {
        const a = place.ans[c.n], q = c.q, ok = q.answer.includes(a), ask = [el("p", { class: "tag" }, `Question ${c.n + 1} of ${qs.length}`), el("h3", { class: "prompt" }, T(q.prompt))];
        if (a === undefined) return [ask, el("div", { class: "choices" }, q.choices.map((t, k) => el("button", { class: "choice", onclick: () => { place.ans[c.n] = k; go(i, "over"); } }, T(t))))];
        return [ask, el("p", { class: ok ? "right verdict" : "wrong verdict" }, ok ? "Right!" : "Not this time."), ok ? null : el("p", {}, "You said: ", T(q.choices[a])), el("p", {}, el("strong", {}, "Answer: "), T(q.choices[q.answer[0]])), el("div", { class: "callout note" }, el("strong", {}, "Why: "), T(q.why))];
      }
      if (!qs.length) return [el("h3", {}, "That is the whole deck."), el("button", { onclick: () => api.finish(l.id) }, "Mark done")];
      const r = result(), missed = quiz.filter(x => !x.q.answer.includes(place.ans[x.n]));
      if (open()) return [el("h3", {}, "Answer every question to finish.")];
      return [el("div", { class: "burst" }, qs.map((_, k) => el("span", { class: k < r.correct ? "on" : "off" }, icon("star")))),
        el("div", { id: "result", role: "status" }, el("h3", { class: r.pass ? "right" : "wrong" }, `${r.correct} of ${r.total} right. ${r.pass ? "Passed!" : "Not yet."}`),
          missed.length ? el("p", {}, r.pass ? "Want a perfect score? Play the cards you missed." : "Play the cards you missed. You can try as often as you like.") : null),
        el("div", { class: "row" }, missed.length ? el("button", { onclick: () => { place.done = false; missed.forEach(x => { place.ans[x.n] = undefined; }); go(cards.indexOf(missed[0])); } }, "Play missed cards") : null,
          el("button", { class: "secondary", onclick: () => { place.done = false; place.ans = []; go(0); } }, "Start the deck again")),
        extra.length ? el("div", {}, el("h3", {}, "Try this next"), el("ul", {}, extra.map(s => el("li", {}, T(s.text), " ", api.itemLink(s.ref))))) : null];
    }
    function draw() {
      const at = place.i, quizAt = at < read.length ? read.length : at;
      faces.forEach((f, i) => {
        f.hidden = whole ? i >= read.length && i !== quizAt : i !== at;
        f.replaceChildren(...[face(cards[i], i)].flat(Infinity).filter(Boolean));
        f.classList.remove("t-left", "t-right", "t-over"); if (turn && i === at) { void f.offsetWidth; f.classList.add("t-" + turn); }
      });
      const now = whole ? quizAt : at, c = cards[now];
      [...bar.children].forEach((s, i) => { const a = cards[i].kind === "quiz" ? place.ans[cards[i].n] : undefined; s.className = `${cards[i].kind}${i <= now ? " on" : ""}${i === now ? " now" : ""}${a !== undefined && !cards[i].q.answer.includes(a) ? " miss" : ""}`; });
      label.textContent = `Card ${now + 1} of ${cards.length}`;
      back.disabled = whole ? now <= read.length : at === 0; back.hidden = whole && back.disabled;
      const wait = c.kind === "quiz" && place.ans[c.n] === undefined;
      next.hidden = c.kind === "end" || wait; next.textContent = c.kind === "quiz" ? (open() ? "Next question" : "See my score") : now === read.length - 1 && qs.length ? "Start the quiz" : "Next";
      skip.hidden = whole || at > 0 || !qs.length || read.length < 2;
      if (whole && place.i < read.length && !next.hidden) place.i = now;
      mode.textContent = whole ? "See it as cards" : "See it as one page";
      root.classList.toggle("whole", whole);
    }
    turning(root, { next: () => { if (!whole && !next.hidden) forward(); }, back: () => { if (!whole && !back.disabled) go(place.i - 1); } });
    root.append(el("div", { class: "deckhead" }, label, bar), ...faces, el("div", { class: "row decknav" }, back, next, skip));
    draw();
    const src = api.sources(l);
    return el("div", {}, el("h2", {}, T(l.title)), api.doneTag(l.id), api.skillTag(l.id), root, el("div", { class: "row under-deck" }, mode), src ? el("details", { class: "src" }, el("summary", {}, "Where this comes from"), src) : null);
  }
  /** Called when the page changes: a finished deck starts from the first card next time. */
  const leave = () => { for (const [id, p] of places) if (p.done) places.delete(id); };
  return { view, leave };
}
