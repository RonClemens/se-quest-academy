// XP, levels, badges, daily challenges, track codes. Pure functions over (state, catalog, config).
import { bestStreak, currentStreak, withChallengeDay, withDone } from "./progress.js";
import { dayNumber, hashString } from "./dates.js";

export function earnedXp(state, catalog, config) {
  let xp = 0;
  for (const [id, score] of Object.entries(state.done)) {
    const item = catalog.get(id);
    if (!item) continue;
    const base = catalog.xpOf(item);
    xp += item.kind === "exercise" ? Math.round(base * score) : base;
  }
  return xp;
}

export function levelFor(xp, config) {
  let cur = config.levels[0];
  for (const l of config.levels) if (xp >= l.xp) cur = l;
  const next = config.levels.find(l => l.level === cur.level + 1) ?? null;
  return { ...cur, next, into: xp - cur.xp, span: next ? next.xp - cur.xp : 0 };
}

export function dailyChallenges(iso, catalog) {
  const h = hashString(iso);
  const pick = (kind, salt) => {
    const items = catalog.list[kind].filter(i => !i.starter);
    return items.length ? items[(h + salt) % items.length] : null;
  };
  return [
    ["lesson", "Pass a lesson check", pick("lesson", 1)],
    ["exercise", "Try an exercise", pick("exercise", 2)],
    ["quest", "Finish a quest", pick("quest", 3)]
  ].filter(c => c[2]).map(([kind, label, item]) => ({ kind, label, id: item.id, title: item.title }));
}

function badgeEarned(rule, state, catalog, config) {
  const done = state.done, ids = Object.keys(done);
  switch (rule.type) {
    case "done-count": return ids.length >= rule.min;
    case "kind-done": return ids.filter(i => catalog.get(i)?.kind === rule.kind).length >= rule.min;
    case "all-starters": return catalog.starters.length > 0 && catalog.starters.every(q => done[q.id] !== undefined);
    case "perfect": return ids.some(i => { const it = catalog.get(i); return it && (it.kind === "exercise" || (it.kind === "lesson" && it.check)) && done[i] >= 1; });
    case "streak": return bestStreak(state.days) >= rule.min;
    case "all-of": return rule.ids.length > 0 && rule.ids.every(i => done[i] !== undefined);
    case "level": return levelFor(earnedXp(state, catalog, config), config).level >= rule.min;
    case "track-done": return done[rule.track] !== undefined && catalog.trackProgress(catalog.get(rule.track), done).stepsComplete;
    default: return false;
  }
}

export function allBadges(catalog, config) {
  const tracks = catalog.list.track.map(t => ({
    id: "track-" + t.id, title: t.title + " track", how: "Finish every step and the capstone of this track.", rule: { type: "track-done", track: t.id }
  }));
  return [...config.badges, ...tracks];
}

export function earnedBadges(state, catalog, config) {
  return allBadges(catalog, config).filter(b => badgeEarned(b.rule, state, catalog, config)).map(b => b.id);
}

/**
 * Record an item as done. Returns { state, xpGained, level, levelUp, newBadges, challengeDone }.
 * `score` 0..1. A lesson or check must be passed by the caller before calling this.
 */
export function completeItem(state, catalog, config, id, { score = 1, today } = {}) {
  const before = { xp: earnedXp(state, catalog, config), badges: earnedBadges(state, catalog, config) };
  let next = withDone(state, id, score);
  let challengeDone = false;
  if (today) {
    const hit = dailyChallenges(today, catalog).some(c => c.id === id);
    if (hit) { next = withChallengeDay(next, dayNumber(today)); challengeDone = true; }
  }
  const xp = earnedXp(next, catalog, config);
  const level = levelFor(xp, config);
  const badges = earnedBadges(next, catalog, config);
  return {
    state: next, xpGained: xp - before.xp, level,
    levelUp: level.level > levelFor(before.xp, config).level,
    newBadges: badges.filter(b => !before.badges.includes(b)), challengeDone
  };
}

export function streakInfo(state, today) {
  const t = dayNumber(today);
  return { current: currentStreak(state.days, t), best: bestStreak(state.days) };
}

/** A completion token for the LMS page, NOT proof: anyone can compute it. Real assurance is the SCORM score. */
export function trackCode(track, name = "") {
  const h = hashString(`${track.id}|${name}|${track.meta.contentVersion}`).toString(36).toUpperCase().padStart(7, "0");
  return `TRK-${h.slice(0, 4)}-${h.slice(4)}`;
}

/**
 * What to tell the LMS. With trackId (a package made for one course) only that track counts.
 * Without it, every track in the bundle must be finished.
 */
export function lmsSummary(state, catalog, trackId = null) {
  const tracks = trackId ? [catalog.get(trackId)].filter(Boolean) : catalog.list.track;
  const p = tracks.map(t => catalog.trackProgress(t, state.done));
  const total = p.reduce((a, x) => a + x.total, 0), done = p.reduce((a, x) => a + x.done, 0);
  return { completed: p.length > 0 && p.every(x => x.capstoneDone), progress: total ? done / total : 0, scorePct: null };
}
