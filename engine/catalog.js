// Read-only index over the built content bundle.
const KINDS = ["concept", "lesson", "quest", "exercise", "track"];

export function buildCatalog(bundle, config) {
  const byId = new Map();
  const list = { concept: [], lesson: [], quest: [], exercise: [], track: [] };
  for (const kind of KINDS) for (const d of bundle[kind + "s"] ?? []) { byId.set(d.id, d); list[kind].push(d); }
  const slots = bundle.slots ?? [];
  const get = id => byId.get(id);
  const xpOf = item => item.xp ?? config.defaultXp[item.kind] ?? 0;

  // Concepts a learner should have done first ("Best after"). Never a lock.
  function bestAfter(id, done) {
    const item = get(id);
    if (!item) return [];
    const concepts = item.kind === "concept" ? [item] : (item.concepts ?? []).map(get).filter(Boolean);
    const wanted = new Set();
    for (const c of concepts) for (const b of c.buildsOn ?? []) if (done[b] === undefined) wanted.add(b);
    return [...wanted];
  }

  function trackSteps(track) { return track.tiers.flatMap(t => t.steps); }

  function trackProgress(track, done) {
    const steps = trackSteps(track);
    const n = steps.filter(s => done[s] !== undefined).length;
    return { done: n, total: steps.length, stepsComplete: n === steps.length, capstoneDone: done[track.id] !== undefined };
  }

  function nextStep(track, done) {
    return trackSteps(track).find(s => done[s] === undefined) ?? null;
  }

  return { byId, list, slots, get, xpOf, bestAfter, trackSteps, trackProgress, nextStep, starters: list.quest.filter(q => q.starter) };
}
