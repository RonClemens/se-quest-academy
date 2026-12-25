// Day numbers from an ISO local date string (YYYY-MM-DD). Days follow the device's own date; the UI supplies the string.
const EPOCH_2020 = 18262; // days from 1970-01-01 to 2020-01-01

export function dayNumber(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`bad date: ${iso}`);
  return Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) - EPOCH_2020;
}

export function isoToday(d = new Date()) {
  const p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function hashString(s) {
  let h = 2166136261 >>> 0; // FNV-1a
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
