// Learner progress: a plain object, saved as a compact string.
//   state = { v: 1, done: { [id]: score 0..1 }, days: [dayNumber...], track: id|null, name: string,
//             piece: 0..5 (playing piece), at: id|null (the board space the piece stands on) }
// `days` holds days on which a daily challenge was finished (last 60).
// The compact form indexes ids through the append-only slot registry (content/_slots.json) so a long course
// still fits in SCORM 1.2 suspend_data (about 4 KB).

/** An item is done when it has an entry, even with a score of 0. Never test done[id] for truthiness. */
export const isDone = (done, id) => done[id] !== undefined;

export function newState() { return { v: 1, done: {}, days: [], track: null, name: "", piece: 0, at: null }; }

export function withDone(state, id, score = 1) {
  const prev = state.done[id];
  const best = prev === undefined ? score : Math.max(prev, score);
  return { ...state, done: { ...state.done, [id]: best } };
}

export function withChallengeDay(state, day) {
  if (state.days.includes(day)) return state;
  return { ...state, days: [...state.days, day].sort((a, b) => a - b).slice(-60) };
}

export function currentStreak(days, today) {
  const set = new Set(days);
  let d = set.has(today) ? today : today - 1;
  let n = 0;
  while (set.has(d)) { n++; d--; }
  return n;
}

export function bestStreak(days) {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  for (const d of sorted) { run = prev !== null && d === prev + 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return best;
}

export function encodeCompact(state, slots) {
  const bits = new Uint8Array(Math.ceil(slots.length / 8));
  const partial = [];
  for (const [id, score] of Object.entries(state.done)) {
    const i = slots.indexOf(id);
    if (i < 0) continue; // unknown id: dropped (content removed or slot registry out of date)
    bits[i >> 3] |= 1 << (i & 7);
    const pct = Math.round(score * 100);
    if (pct !== 100) partial.push([i, pct]);
  }
  let hex = "";
  for (const b of bits) hex += b.toString(16).padStart(2, "0");
  hex = hex.replace(/(00)+$/, "");
  const t = state.track ? slots.indexOf(state.track) : -1;
  const o = { v: 1, d: hex };
  if (partial.length) o.s = partial;
  if (state.days.length) o.a = state.days;
  if (t >= 0) o.t = t;
  if (state.name) o.n = state.name;
  if (state.piece) o.p = state.piece;
  const at = state.at ? slots.indexOf(state.at) : -1;
  if (at >= 0) o.w = at;
  return JSON.stringify(o);
}

export function decodeCompact(str, slots) {
  const s = newState();
  if (!str) return s;
  let o;
  try { o = JSON.parse(str); } catch { return s; }
  if (!o || o.v !== 1 || typeof o.d !== "string") return s;
  const partial = new Map(o.s ?? []);
  for (let i = 0; i < slots.length; i++) {
    const byte = parseInt(o.d.slice((i >> 3) * 2, (i >> 3) * 2 + 2) || "00", 16) || 0;
    if (byte & (1 << (i & 7))) s.done[slots[i]] = (partial.has(i) ? partial.get(i) : 100) / 100;
  }
  s.days = Array.isArray(o.a) ? o.a.filter(Number.isInteger) : [];
  s.track = Number.isInteger(o.t) && slots[o.t] ? slots[o.t] : null;
  s.name = typeof o.n === "string" ? o.n.slice(0, 40) : "";
  s.piece = Number.isInteger(o.p) && o.p >= 0 && o.p < 6 ? o.p : 0;
  s.at = Number.isInteger(o.w) && slots[o.w] ? slots[o.w] : null;
  return s;
}
