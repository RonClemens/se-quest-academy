// The program map: how far along each course and each role's path is. Pure functions over reference/program/program-map.json.

/** Lessons, minutes and steps of one course. `basics` counts only the lessons to look at. */
export function courseFacts(catalog, program, trackId, done, basicsOnly = false) {
  const track = catalog.get(trackId), steps = basicsOnly ? program.basics[trackId] : catalog.trackSteps(track);
  return { track, steps, minutes: steps.reduce((n, s) => n + (catalog.get(s).minutes ?? 0), 0), done: steps.filter(s => done[s] !== undefined).length, total: steps.length, next: steps.find(s => done[s] === undefined) ?? null };
}

/** A role's courses in order: the start course, then each course in full or only its basics. Null for an unknown role. */
export function rolePath(catalog, program, roleId, done) {
  const path = program.paths.find(p => p.id === roleId);
  if (!path) return null;
  const courses = [program.start, ...program.order].map(id => { const full = id === program.start || path.full.includes(id); return { ...courseFacts(catalog, program, id, done, !full), id, full }; });
  const sum = k => courses.reduce((n, c) => n + c[k], 0);
  return { id: path.id, why: path.why, courses, minutes: sum("minutes"), done: sum("done"), total: sum("total"), next: courses.find(c => c.next)?.next ?? null };
}

/** "45 minutes", "1 hour", "2.5 hours": to the nearest half hour once it passes an hour. */
export function hoursText(minutes) {
  if (minutes < 55) return `${Math.max(5, Math.round(minutes / 5) * 5)} minutes`;
  const h = Math.round(minutes / 30) / 2;
  return `${h} hour${h === 1 ? "" : "s"}`;
}
