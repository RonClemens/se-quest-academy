// The game: a world map, a board for each review, the die, boss battles, quests that tick themselves, and the card you win.
// Rules live in engine/board.js. `api` is what main.js lends: el, T, catalog, state(), update(patch), finish(id, score), render(), itemLink, bestAfterNote.
import { buildBoards, hasOpenCore, boardSteps, boardProgress, currentStage, nextSpace, pieceAt, rollPath } from "./engine/index.js";
import { icon, die, piece, monster, svg, PIECES } from "./art.js";

const KIND = {
  lesson: { name: "Lesson", say: "Turn over a few short cards. Then pass the quiz.", go: "Open the deck" },
  quest: { name: "Quest", say: "A few steps with a prize at the end.", go: "Start the quest" },
  boss: { name: "Boss battle", say: "Something is wrong at this review. Find it, then fix it.", go: "Fight the boss" },
  rate: { name: "Judge's table", say: "Stamp each statement. Then turn it over to see what the expert said.", go: "Take a seat" },
  concept: { name: "Idea card", say: "One idea in a few words.", go: "Read the card" }
};
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = ms => new Promise(r => setTimeout(r, calm() ? 0 : ms));
const mix = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function createGame(api, events) {
  const { el, T, catalog } = api;
  const boards = buildBoards(catalog, events), byId = new Map(boards.map(b => [b.id, b]));
  const homeOf = id => boards.find(b => boardSteps(b).includes(id)) ?? null;
  const typeOf = id => { const i = catalog.get(id); return i.kind === "exercise" ? (i.mode === "knockout" ? "boss" : "rate") : i.kind; };
  const titleOf = id => T(catalog.get(id).title).replace(/^Boss: /, "");
  const isDone = id => api.state().done[id] !== undefined;
  const open = b => b.stages.length > 0;
  const hrefOf = b => "#/board/" + b.id;

  // ---------- cards that pop up ----------
  let pop = null, before = null;
  function closePop(refocus = true) { if (!pop) return; pop.remove(); pop = null; if (refocus) before?.focus?.({ preventScroll: true }); }
  function openPop(label, cls, ...kids) {
    closePop(false); before = document.activeElement;
    pop = el("div", { class: "scrim", onclick: e => { if (e.target === pop) closePop(); } }, el("div", { class: "popcard " + cls, role: "dialog", "aria-label": label }, ...kids));
    document.body.append(pop); (pop.querySelector("[data-main]") ?? pop.querySelector("a, button"))?.focus({ preventScroll: true });
  }
  addEventListener("keydown", e => { if (e.key === "Escape") closePop(); });

  function spaceCard(id) {
    const k = typeOf(id), i = catalog.get(id), done = isDone(id);
    openPop(titleOf(id), "k-" + k, el("div", { class: "band" }, icon(k), KIND[k].name),
      k === "boss" ? monster(id, done) : null, el("h3", {}, titleOf(id)), el("p", {}, KIND[k].say),
      el("p", { class: "muted" }, done ? "You cleared this space. You can play it again." : `Win up to ${catalog.xpOf(i)} XP.`), done ? null : api.bestAfterNote(id),
      el("div", { class: "row" }, el("a", { class: "btn", href: "#/item/" + id, "data-main": true, onclick: () => { api.update({ at: id }); } }, done ? "Play again" : KIND[k].go), el("button", { class: "secondary", onclick: () => closePop() }, "Close")));
  }

  /** The card you win. `r` is completeItem's result, `was` the progress before it. */
  function winCard(id, r, badgeTitles, was) {
    const b = homeOf(id), st = b?.stages.find(s => s.steps.includes(id)), now = api.state().done, inQuest = quest && quest.id !== id && refs(quest.id).includes(id);
    const nxt = b && nextSpace(b, now), i = catalog.get(id), extra = [];
    if (st && st.steps.every(s => now[s] !== undefined) && !st.steps.every(s => was[s] !== undefined)) extra.push(boardProgress(b, now).cleared ? `Board cleared: ${b.abbr}!` : `Stage cleared: ${st.name}`);
    if (r.levelUp) extra.push(`Level up! Level ${r.level.level}: ${r.level.title}`);
    for (const t of badgeTitles) extra.push(`New badge: ${t}`);
    if (r.challengeDone) extra.push("Daily challenge done");
    openPop("You cleared a space", "win", el("div", { class: "burst" }, icon("star"), icon("star"), icon("star")),
      el("h3", {}, i.kind === "quest" ? "Quest complete!" : "Space cleared!"), el("p", { class: "gain" }, `+${r.xpGained} XP`),
      extra.length ? el("ul", { class: "plain" }, extra.map(x => el("li", {}, x))) : null,
      i.kind === "quest" && i.opensUp?.length ? el("p", {}, "This opens up: ", i.opensUp.filter(o => catalog.get(o)).flatMap((o, n) => [n ? ", " : "", api.itemLink(o)])) : null,
      el("div", { class: "row" },
        inQuest ? el("a", { class: "btn", href: "#/item/" + quest.id, "data-main": true }, "Back to the quest")
          : b ? el("a", { class: "btn", href: hrefOf(b), "data-main": true }, "Back to the board") : null,
        !inQuest && nxt ? el("a", { class: "btn secondary", href: "#/item/" + nxt, onclick: () => { api.update({ at: nxt }); } }, "Next space") : null,
        el("button", { class: "secondary", onclick: () => closePop() }, "Stay here")));
  }

  // ---------- laying a road through spaces ----------
  /** Puts the spaces in rows that turn back and forth, then draws one road through them all. Runs again when the width changes. */
  function road(board, cell) {
    const path = [svg("path", { class: "road" }), svg("path", { class: "road-line" })], art = svg("svg", { class: "roadart", "aria-hidden": "true" }, ...path);
    board.prepend(art);
    const lay = () => {
      const w = board.clientWidth; if (!w) return;
      const cols = Math.max(3, Math.min(6, Math.floor(w / cell))), pts = [];
      let row = 0;   // rows alternate across stages too, so the road never jumps back
      for (const track of board.querySelectorAll(".track")) {
        const kids = [...track.children]; track.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
        kids.forEach((k, i) => { const c = i % cols, r = Math.floor(i / cols); k.style.gridRow = r + 1; k.style.gridColumn = (row + r) % 2 ? cols - c : c + 1; });
        row += Math.ceil(kids.length / cols);
      }
      const o = board.getBoundingClientRect();
      for (const t of board.querySelectorAll(".track .tile")) { const q = t.getBoundingClientRect(); pts.push([q.left - o.left + q.width / 2, q.top - o.top + q.height / 2]); }
      art.setAttribute("viewBox", `0 0 ${o.width} ${o.height}`);
      const d = pts.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [px, py] = pts[i - 1]; if (Math.abs(py - y) < 4) return `L${x} ${y}`; const m = (py + y) / 2; return `C${px} ${m} ${x} ${m} ${x} ${y}`; }).join(" ");
      path.forEach(p => p.setAttribute("d", d));
      board.dispatchEvent(new Event("laid"));
    };
    new ResizeObserver(lay).observe(board);
    return lay;
  }

  // ---------- the world map ----------
  function regionTile(b, n) {
    const done = api.state().done, p = boardProgress(b, done), here = homeOf(api.state().at) === b || (!api.state().at && !n);
    const starter = b.stages.flatMap(s => s.steps).find(s => catalog.get(s).starter && !isDone(s));
    return el("li", {}, el("a", { class: `space region c${n % 6}${open(b) ? "" : " fog"}${p.cleared ? " cleared" : ""}`, href: open(b) ? hrefOf(b) : "#/reference", "aria-label": open(b) ? `${b.abbr}, ${b.name}: ${p.done} of ${p.total} spaces cleared` : `${b.abbr}, ${b.name}: coming later. Opens the review reference.` },
      el("span", { class: "tile" }, open(b) ? (n ? b.abbr : icon("flag")) : [icon("cloud"), el("span", { class: "under" }, b.abbr)], p.cleared ? el("span", { class: "mark" }, icon("star")) : starter ? el("span", { class: "mark new" }, "!") : null),
      el("span", { class: "name" }, n ? b.name : b.abbr), open(b) ? el("span", { class: "mini" }, meter(p)) : el("span", { class: "muted" }, "Coming later"), here ? el("span", { class: "stand" }, piece(api.state().piece)) : null));
  }
  function meter(p) { const f = el("span", { class: "fill" }); f.style.width = `${p.total ? Math.round(p.done / p.total * 100) : 0}%`; return f; }
  const nextBoard = () => {
    const s = api.state(), tr = s.track && catalog.get(s.track), n = tr && catalog.nextStep(tr, s.done), last = homeOf(s.at);
    return (n && homeOf(n)) || (last && hasOpenCore(last, s.done) ? last : boards.find(b => hasOpenCore(b, s.done))) || boards[0];
  };
  function viewMap() {
    const s = api.state(), nb = nextBoard(), map = el("div", { class: "board map" }, el("ol", { class: "track" }, boards.map(regionTile)));
    road(map, 150);
    return el("div", {}, el("h2", {}, "World map"), el("p", {}, "Start at Base camp for the whole trip in about an hour. Then learn how much a small job needs, how to work as a team, how the papers grow up with the design, how to handle risk and choices, how to plan and measure, and how to hand your work over. Every other stop on the road is a review. Clear its board to win the region. Nothing is locked, so go where you like."),
      el("div", { class: "row hud" }, el("a", { class: "btn big", href: hrefOf(nb) }, `Play: ${nb.abbr}`), pieces(s.piece)), map);
  }
  function pieces(cur) {
    return el("div", { class: "pieces", role: "group", "aria-label": "Your playing piece" }, PIECES.map(([name], i) => el("button", { class: "secondary", "aria-pressed": String(i === cur), "aria-label": name, title: name, onclick: () => { api.update({ piece: i }); api.render(); } }, piece(i))));
  }

  // ---------- one board ----------
  function viewBoard(id) {
    const b = byId.get(id); if (!b || !open(b)) return null;
    const s = api.state(), p = boardProgress(b, s.done), stage = currentStage(b, s.done), next = nextSpace(b, s.done), i = boards.indexOf(b), after = boards.slice(i + 1).find(open);
    const tiles = new Map(), pawn = el("span", { class: "pawn" }, piece(s.piece));
    const space = sid => {
      const k = typeOf(sid), done = isDone(sid), t = el("button", { class: `space k-${k}${done ? " done" : ""}${sid === next ? " next" : ""}`, "data-space": sid, "aria-label": `${KIND[k].name}: ${titleOf(sid)}${done ? ", cleared" : sid === next ? ", next" : ""}`, onclick: () => { put(sid); spaceCard(sid); } },
        el("span", { class: "tile" }, icon(k), done ? el("span", { class: "mark" }, icon("star")) : null), el("span", { class: "name" }, titleOf(sid)));
      tiles.set(sid, t); return el("li", {}, t);
    };
    const board = el("div", { class: `board c${i % 6}` }, b.stages.map((st, n) => {
      const got = st.steps.filter(isDone).length;
      return el("section", { class: "stage" + (st === stage ? " now" : "") }, el("h3", {}, `Stage ${n + 1}: ${st.name}`, el("span", { class: "count" }, `${got} of ${st.steps.length}`)), el("ol", { class: "track" }, st.steps.map(space)));
    }), pawn);
    let at = pieceAt(b, s);
    const stand = () => { const t = tiles.get(at)?.querySelector(".tile"); if (!t) return; const o = board.getBoundingClientRect(), q = t.getBoundingClientRect(); pawn.style.left = `${q.left - o.left + q.width / 2}px`; pawn.style.top = `${q.top - o.top + 6}px`; };
    const put = sid => { at = sid; stand(); api.update({ at: sid }); };
    road(board, 120); board.addEventListener("laid", stand);

    const face = el("span", { class: "face" }, die(6)), said = el("p", { class: "said", role: "status" }, stage ? "Roll to land on an open space in this stage. Or tap any space." : "Board cleared! Every space is a star.");
    const roll = el("button", { class: "roll", disabled: !stage, onclick: async () => {
      roll.disabled = true; const n = 1 + Math.floor(Math.random() * 6), hops = rollPath(b, { ...api.state(), at }, n);
      for (let k = 0; k < 7; k++) { face.replaceChildren(die(1 + (n + k * 5) % 6)); await wait(70); }
      face.replaceChildren(die(n)); said.textContent = `You rolled ${n}.`; await wait(250);
      for (const h of hops) { if (!board.isConnected) return; at = h; stand(); tiles.get(h).scrollIntoView({ block: "nearest" }); await wait(230); }
      if (!board.isConnected) return;
      put(at); roll.disabled = false; said.textContent = `You rolled ${n}. You are on: ${titleOf(at)}`; spaceCard(at);
    } }, face, "Roll");
    const cap = b.capstone && catalog.get(b.capstone);
    return el("div", {}, el("p", { class: "crumb" }, el("a", { href: "#/quests" }, "World map")), el("h2", {}, i ? `${b.abbr}: ${b.name}` : b.abbr),
      el("div", { class: "hud sticky" }, el("div", { class: "row" }, roll, next ? el("button", { class: "secondary", onclick: () => { put(next); spaceCard(next); } }, "Next space") : null, el("span", { class: "stars" }, icon("star"), `${p.done} of ${p.total}`)), said),
      board,
      el("div", { class: "goal card" }, icon("flag"), el("div", {}, el("h3", {}, p.cleared ? "Region won!" : "The goal"),
        el("p", {}, p.cleared ? "You cleared every space on this board." : `Clear all ${p.total} spaces to win this region.${b.stages.some(s => s.extra) ? " The idea cards are extra." : ""}`),
        el("div", { class: "row" }, cap ? el("a", { class: "btn secondary", href: "#/track/" + cap.id }, "Final challenge: " + T(cap.capstone.title)) : null, after ? el("a", { class: "btn" + (p.cleared ? "" : " secondary"), href: hrefOf(after) }, "Go to " + after.abbr) : null))));
  }

  // ---------- boss battle ----------
  function viewBoss(x) {
    const others = (x.decoys ?? []).map(d => catalog.get(d)).filter(Boolean), stageEl = el("div", { class: "arena" }), log = el("div", { class: "log", "aria-live": "polite" });
    let misses = 0, round = 0;
    const rounds = [{ ask: "What is wrong here?", of: d => d.failureMode.name, hit: "You found it!" }, { ask: "How do you fix it?", of: d => d.failureMode.fix, hit: "That is the fix!" }];
    const top = () => {
      const hp = el("span", { class: "hp", role: "img", "aria-label": `Boss: ${2 - round} of 2 hit points left` }, [0, 1].map(k => el("span", { class: k < 2 - round ? "on" : "" })));
      return el("div", { class: "foe" }, monster(x.id, round > 1), hp, el("span", { class: "hearts", role: "img", "aria-label": `You: ${3 - Math.min(misses, 2)} of 3 hearts left` }, [0, 1, 2].map(k => el("span", { class: k < 3 - Math.min(misses, 2) ? "on" : "" }, icon("heart")))));
    };
    function draw() {
      const foe = top(), r = rounds[round];
      if (!r) {
        stageEl.replaceChildren(foe, el("div", { id: "reveal" }, el("h3", { class: "right" }, "Boss beaten!"), el("p", {}, el("strong", {}, T(x.failureMode.name))), el("p", {}, el("strong", {}, "Why it fails: "), T(x.failureMode.whyItFails)), el("p", {}, el("strong", {}, "Fix: "), T(x.failureMode.fix)),
          el("button", { class: "secondary", onclick: () => { misses = 0; round = 0; log.replaceChildren(); draw(); } }, "Fight again")));
        return;
      }
      const cards = mix([x, ...others]).map(d => el("button", { class: "choice", onclick: e => {
        if (d !== x) {
          misses++; e.currentTarget.disabled = true; e.currentTarget.classList.add("no"); log.replaceChildren(el("p", { class: "wrong" }, round ? "The boss blocks it. That fixes a different problem. Try another card." : "The boss blocks it. That is not the problem in this story. Read it again and try another card."));
          stageEl.firstChild.replaceWith(top()); stageEl.firstChild.classList.add("shake"); return;
        }
        round++; log.replaceChildren(el("p", { class: "right" }, r.hit)); draw();
        if (round === rounds.length) api.finish(x.id, Math.max(1 - misses * 0.25, 0.5), true); else stageEl.querySelector(".choice").focus({ preventScroll: true });
      } }, T(r.of(d))));
      stageEl.replaceChildren(...[foe, el("h3", {}, `Round ${round + 1} of 2: ${r.ask}`), round ? el("p", { class: "muted" }, "The problem: ", T(x.failureMode.name)) : null, el("div", { class: "choices" }, cards)].filter(Boolean));
      if (round) stageEl.firstChild.classList.add("hit");
    }
    draw();
    return el("div", {}, el("h2", {}, T(x.title)), api.doneTag(x.id), el("p", { class: "story" }, T(x.scenario)), log, stageEl);
  }

  // ---------- quests ----------
  let quest = null;   // the quest being played, and the steps ticked by hand
  const refs = id => catalog.get(id).steps.map(s => s.ref).filter(r => r && catalog.get(r));
  const STEP = { read: "lesson", exercise: "boss", reflect: "concept", arena: "rate" }, STEPNAME = { read: "Learn", exercise: "Challenge", reflect: "Think", arena: "Workbench" };
  function viewQuest(q) {
    if (quest?.id !== q.id) quest = { id: q.id, ticks: new Set() };
    const won = isDone(q.id), auto = s => s.ref && catalog.get(s.ref), ok = q.steps.map((s, i) => won || (auto(s) ? isDone(s.ref) : quest.ticks.has(i))), cur = ok.indexOf(false);
    return el("div", { class: "questpage" }, el("h2", {}, T(q.title)), api.doneTag(q.id), el("p", {}, T(q.why)),
      el("ol", { class: "qsteps" }, q.steps.map((s, i) => el("li", { class: ok[i] ? "ok" : i === cur ? "cur" : "" }, el("span", { class: "num" }, ok[i] ? icon("star") : i + 1),
        el("div", {}, el("span", { class: "tag" }, STEPNAME[s.type] ?? s.type), el("p", {}, T(s.text)),
          auto(s) ? (ok[i] ? api.itemLink(s.ref) : el("a", { class: "btn" + (i === cur ? "" : " secondary"), href: "#/item/" + s.ref }, "Go"))
            : ok[i] ? null : el("button", { class: i === cur ? "" : "secondary", onclick: () => { quest.ticks.add(i); api.render(); } }, "I did it"))))),
      won ? el("p", {}, "This opens up: ", (q.opensUp ?? []).filter(o => catalog.get(o)).flatMap((o, n) => [n ? ", " : "", api.itemLink(o)]))
        : el("div", { class: "chest" + (cur < 0 ? " ready" : "") }, el("p", {}, cur < 0 ? "Every step is done. Open the chest!" : `Do all ${q.steps.length} steps to open the chest.`), el("button", { disabled: cur >= 0, onclick: () => api.finish(q.id) }, `Open the chest: ${catalog.xpOf(q)} XP`)));
  }
  /** The line at the top of a page you reached from a quest or a board. */
  function tracker(id) {
    if (quest && quest.id !== id && !isDone(quest.id) && refs(quest.id).includes(id)) {
      const q = catalog.get(quest.id), n = q.steps.findIndex(s => s.ref === id) + 1;
      return el("p", { class: "tracker" }, icon("quest"), el("span", {}, `Quest step ${n} of ${q.steps.length}: `, el("a", { href: "#/item/" + q.id }, T(q.title))));
    }
    const b = homeOf(id);
    return b ? el("p", { class: "crumb" }, el("a", { href: "#/quests" }, "World map"), " › ", el("a", { href: hrefOf(b) }, b.abbr + (b === boards[0] ? "" : " board"))) : null;
  }
  return { boards, viewMap, viewBoard, viewBoss, viewQuest, tracker, winCard, closePop, nextBoard, hrefOf, myPiece: () => piece(api.state().piece) };
}
