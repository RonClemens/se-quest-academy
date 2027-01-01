// Which test step fits the page you are on, and what must happen before it. No DOM here: the panel passes in what it sees.
// A step in features.json can say:
//   on     pages where you do it (defaults to the feature's `on`)      then   pages it may take you to
//   needs  what must come first: a step id, or { do, done, at, press, open, on }
//   done   the sign that you tried it: { at, text }, { click }, { hash } or { returned }
export const list = x => x == null ? [] : Array.isArray(x) ? x : [x];

export const PAGES = {
  today: "the Today page", program: "the Program page", quests: "the world map", board: "a game board", quest: "a quest", lesson: "a lesson", concept: "an idea card", boss: "a boss battle",
  judge: "a judge's table", guidance: "a lesson with the card Your contract decides", tracks: "Tracks", skills: "Skills", skill: "a skill", track: "a track", badges: "Badges", reference: "Reference", documents: "Documents for each review", settings: "Settings", item: "a lesson, quest or boss"
};
/** Every name that fits a page. An item page is "item", its own kind, and "guidance" when it lists more than one guide. */
export function pageKinds(hash, docOf) {
  const [a, b] = (hash.replace(/^#\//, "") || "today").split("/");
  if (a !== "item") return [a];
  const d = docOf(b); if (!d) return [];
  return ["item", d.kind === "exercise" ? (d.mode === "knockout" ? "boss" : "judge") : d.kind, ...(d.guidance ? ["guidance"] : [])];
}
const any = (want, have) => list(want).some(k => have.includes(k));
export const onOf = (f, s) => list(s.on ?? f.on);
export const fits = (f, s, kinds) => any(onOf(f, s), kinds);
export const passes = (s, kinds) => any(s.then, kinds);

/** What stops this step from being confirmed now: null, { do, ... } to do first, or { try: true } when it only has to be tried.
 *  know = { kinds, met(step), sees(condition, key) }. */
export function blocker(f, s, know, seen = []) {
  if (know.met(s)) return null;
  const home = { open: s.open ?? f.open, on: onOf(f, s) };
  if (!fits(f, s, know.kinds) && !passes(s, know.kinds)) return { do: `Open ${PAGES[home.on[0]]}.`, at: s.at, ...home };
  for (const [i, n] of list(s.needs).entries()) {
    if (typeof n === "string") {
      const first = f.steps.find(x => x.id === n);
      if (!first || know.met(first) || seen.includes(n)) continue;
      const b = blocker(f, first, know, [...seen, s.id]);
      return b?.do ? b : { do: first.do, at: first.at, open: first.open ?? f.open, on: onOf(f, first) };
    }
    if (!know.sees(n.done, `${s.id}/${i}`)) return { ...home, ...n, on: n.on ? list(n.on) : home.on };
  }
  return s.done ? { try: true } : null;
}

/** The feature and step to show after a page change. `from` is the page you came from, empty when the app was just opened. `answered(f, s)` is false for every step in Guide. */
export function pickStep(features, now, { kinds, from, met, answered }) {
  const cur = features.find(f => f.id === now.feature), here = cur?.steps[now.step];
  if (cur) {
    const stays = (s, i) => fits(cur, s, kinds) || (passes(s, kinds) && !answered(cur, s) && (met(cur, s) ? !from.length || fits(cur, s, from) : i === now.step));
    const ok = cur.steps.map(stays), first = test => cur.steps.findIndex((s, i) => ok[i] && test(s, i));
    // a step you just did, then the one you are on, then the first one left
    for (const i of [first(s => s.done && !answered(cur, s) && met(cur, s) && passes(s, kinds)), here && ok[now.step] && !answered(cur, here) ? now.step : -1, first(s => !answered(cur, s))]) if (i >= 0) return { feature: cur.id, step: i };
    if (cur.follow === false && ok.some(Boolean)) return { feature: cur.id, step: now.step };
  }
  const all = features.filter(f => f.follow !== false && f.steps.some(s => fits(f, s, kinds)));
  const left = f => f.steps.findIndex(s => fits(f, s, kinds) && !answered(f, s));
  const f = all.find(x => left(x) >= 0) ?? (all.includes(cur) ? cur : all[0]);
  if (!f) return now;
  return { feature: f.id, step: left(f) >= 0 ? left(f) : f === cur && here && fits(f, here, kinds) ? now.step : f.steps.findIndex(s => fits(f, s, kinds)) };
}
