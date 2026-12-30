// The game board: which spaces each review has, where to go next, and where a die roll lands. Pure functions.

/** Drop "Tier 1: " or "CDR: " from a tier name: "Tier 2: prove it" becomes "Prove it". */
const stageName = s => { const t = s.replace(/^[^:]{1,12}: /, ""); return t[0].toUpperCase() + t.slice(1); };

/** Concepts with what they build on first. */
function inOrder(concepts) {
  const by = new Map(concepts.map(c => [c.id, c])), out = [], seen = new Set();
  const add = c => { if (!c || seen.has(c.id)) return; seen.add(c.id); (c.buildsOn ?? []).forEach(b => add(by.get(b))); out.push(c.id); };
  concepts.forEach(add);
  return out;
}

/** The first board: the whole life cycle in one trip, then the idea cards. */
export const BASE = { id: "foundations", abbr: "Base camp", name: "Start here" };
/** The board for fitting the work to the size of the job. It comes early, for people who think a small product needs none of this. */
export const SIZE = { id: "size", abbr: "Size", name: "Big jobs, small jobs" };
/** The board for how a team works, which belongs to no single review. */
export const TEAM = { id: "program", abbr: "Team", name: "Working as one team" };
/** The board for how the contract documents (CDRLs) grow up with the design. It runs across every review. */
export const DOCS = { id: "documentation", abbr: "Papers", name: "Engineering the Documentation" };
/** The board for risk and for making a fair choice. Every review asks about both. */
export const RISK = { id: "risk", abbr: "Risk", name: "Risk and choices" };
/** The board for schedules, cost and measures. */
export const PLAN = { id: "plan", abbr: "Plan", name: "Plan and measure" };
/** The board for trying it with real users, handing it over and retiring it. */
export const HANDS = { id: "hands", abbr: "Hands", name: "Into good hands" };
/** The board for the one project that a learner carries through every stage. It uses what the other boards teach. */
export const PROJECT = { id: "project", abbr: "Project", name: "One project, cradle to grave" };
/** Boards that belong to no single review, in map order. They come before the reviews. */
export const COURSES = [BASE, SIZE, TEAM, DOCS, RISK, PLAN, HANDS, PROJECT];

/** The map region a lesson, quest or exercise belongs to: its review, or a course board. An exercise that names neither is on the team board. */
export const regionOf = (i, events) => i.setrEvent ?? i.region ?? COURSES.find(c => c.abbr === i.group)?.id ?? (i.kind === "exercise" ? TEAM.id : events.find(e => e.abbr === i.group)?.id);

/**
 * One board per region of the map, in map order: the course boards (base camp first), then every review in the usual order.
 * A review with no content yet has no stages. Returns [{ id, abbr, name, stages: [{ name, steps }], capstone }].
 */
export function buildBoards(catalog, events) {
  const eventOf = i => regionOf(i, events);
  const reviews = [...COURSES, ...[...events].sort((a, b) => a.sequence - b.sequence)].map(ev => {
    const stages = [], tracks = [];
    for (const t of catalog.list.track) for (const tier of t.tiers) {
      const steps = tier.steps.filter(s => eventOf(catalog.get(s)) === ev.id && !catalog.get(s).starter);
      if (steps.length) { stages.push({ name: stageName(tier.name), steps }); tracks.push(t); }
    }
    // The capstone is the goal of the track's last board.
    const t = tracks.at(-1), last = t && eventOf(catalog.get(catalog.trackSteps(t).at(-1))) === ev.id;
    return { id: ev.id, abbr: ev.abbr, name: ev.name, stages, capstone: last ? t.id : null };
  });
  // Idea cards are extra: the lessons teach the same ideas, so they never hold anyone at base camp.
  const [base, ...rest] = reviews;
  return [{ ...base, stages: [...base.stages, { name: "Starter quests", steps: catalog.starters.map(q => q.id) }, { name: "Idea cards", steps: inOrder(catalog.list.concept), extra: true }] }, ...rest];
}

/** True while a stage that is not an extra still has an open space. */
export const hasOpenCore = (b, done) => b.stages.some(s => !s.extra && s.steps.some(x => done[x] === undefined));

export const boardSteps = b => b.stages.flatMap(s => s.steps);

/** Extra stages (the idea cards) do not count toward clearing a board. */
export function boardProgress(b, done) {
  const steps = b.stages.filter(s => !s.extra).flatMap(s => s.steps), n = steps.filter(s => done[s] !== undefined).length;
  return { done: n, total: steps.length, cleared: steps.length > 0 && n === steps.length };
}

/** The first stage that still has an open space, or null when the board is cleared. */
export const currentStage = (b, done) => b.stages.find(s => s.steps.some(x => done[x] === undefined)) ?? null;

export const nextSpace = (b, done) => currentStage(b, done)?.steps.find(s => done[s] === undefined) ?? null;

/** Where the piece stands: where it was left on this board, else the next open space, else the last space. */
export const pieceAt = (b, state) => { const all = boardSteps(b); return all.includes(state.at) ? state.at : nextSpace(b, state.done) ?? all.at(-1) ?? null; };

/**
 * A roll of n moves the piece over n open spaces of the current stage, counting on from where it stands and round to
 * the stage's start again. It never leaves the stage, so a roll cannot skip ahead of what comes first.
 * Returns the spaces passed over; the last one is where it lands.
 */
export function rollPath(b, state, n) {
  const stage = currentStage(b, state.done);
  if (!stage) return [];
  const from = stage.steps.indexOf(state.at), turn = [...stage.steps.slice(from + 1), ...stage.steps.slice(0, from + 1)];
  const open = turn.filter(s => state.done[s] === undefined);
  return Array.from({ length: n }, (_, i) => open[i % open.length]);
}
