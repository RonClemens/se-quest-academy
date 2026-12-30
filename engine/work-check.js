// Checks a learner's own work in "One project": a data file exported from the SE Workbench, read in the browser and never kept.
// Pure functions. They check facts (a parent, a number, a planned check). They cannot judge if the words are good, and never say so.

const NEED = "pump-need", LIMIT = 0.5;
const list = (d, k) => Array.isArray(d?.[k]) ? d[k] : [];
const text = v => String(v ?? "").trim();
const short = s => { const t = text(s).replace(/\s+/g, " "); return `"${t.length > 60 ? t.slice(0, 57) + "..." : t}"`; };
const names = (xs, f) => xs.slice(0, 3).map(x => short(f(x))).join(", ") + (xs.length > 3 ? `, and ${xs.length - 3} more` : "");

/** "0.4 seconds", "400 ms" or a number and its unit, in seconds. Null when it is not a time. */
export function seconds(value, unit) {
  const n = parseFloat(text(value).replace(/^[^\d.-]+/, "")), u = (text(unit) || text(value).replace(/^[^a-z]*/i, "")).toLowerCase();
  if (!Number.isFinite(n) || n < 0) return null;
  if (/^(ms|msec|millisecond)/.test(u)) return n / 1000;
  return /^s(ec|econd|ecs|econds)?\b/.test(u) ? n : null;
}
const timeOf = r => { for (const p of r.typeDetails?.performanceParameters ?? []) { const s = seconds(p.targetValue, p.unit); if (s !== null) return s; } return null; };
const near = (a, b) => Math.abs(a - b) < 1e-9;

const FUZZY = /\b(fast|quick(ly)?|easy|easily|safe(ly)?|reliabl[ey]|user[- ]friendly|good|enough|adequate(ly)?|sufficient(ly)?|as needed|if possible|soon|nice|simple|modern|robust)\b/i;
const isStop = r => /\bstop/i.test(text(r.statement));

/** The parts every chapter uses. */
function read(d) {
  const reqs = list(d, "requirements"), byId = new Map(reqs.map(r => [r.id, r])), kids = id => reqs.filter(r => r.parentRequirementId === id);
  const planned = new Set(list(d, "verificationEvents").filter(v => v.method).map(v => v.requirementId));
  const promises = kids(NEED), stop = promises.find(r => isStop(r) && timeOf(r) !== null && near(timeOf(r), LIMIT)) ?? promises.find(isStop) ?? null;
  return { reqs, byId, kids, planned, promises, stop };
}
const row = (ok, good, fix) => ({ ok, text: ok ? good : fix });

const CHECKS = {
  promise(d) {
    const { reqs, byId, planned, promises, stop } = read(d), own = reqs.filter(r => r.id !== NEED);
    const orphans = own.filter(r => !byId.has(r.parentRequirementId)), noShall = own.filter(r => !/\bshall\b/i.test(text(r.statement))), fuzzy = own.filter(r => FUZZY.test(text(r.statement))), unplanned = promises.filter(r => !planned.has(r.id));
    return [
      row(promises.length >= 6, `You have ${promises.length} requirements under the need.`, `You have ${promises.length} of 6 requirements under the need. For each one, pick the need as the parent.`),
      row(own.length > 0 && !orphans.length, "Every requirement has a parent.", own.length ? `These have no parent: ${names(orphans, r => r.statement)}.` : "Write your first requirement, and pick the need as its parent."),
      row(own.length > 0 && !noShall.length, "Every requirement says \"shall\".", own.length ? `These don't say "shall": ${names(noShall, r => r.statement)}.` : "Use the word \"shall\" in each one."),
      row(own.length > 0 && !fuzzy.length, "I found no feel-good words.", own.length ? `Look for a feel-good word here: ${names(fuzzy, r => `${r.statement}`)}. Put a number in its place.` : "Use numbers in place of words like \"fast\"."),
      row(!!stop && near(timeOf(stop) ?? -1, LIMIT), "The stop has its number: 0.5 seconds.", stop ? "The stop requirement needs its number. Open it, add a parameter, and enter 0.5 with the unit seconds." : "One requirement is missing: the stand shall stop within 0.5 seconds."),
      row(promises.length > 0 && !unplanned.length, "Every requirement has a planned check.", promises.length ? `Plan a check for: ${names(unplanned, r => r.statement)}.` : "Plan a check for each requirement: test, analysis, inspection or demonstration.")
    ];
  },
  jobs(d) {
    const subs = list(d, "logicalSubsystems"), links = list(d, "interfaces").filter(i => i.scope === "subsystem"), used = new Set(links.flatMap(i => [i.aId, i.bId]));
    const bare = subs.filter(s => text(s.description).length < 10), alone = subs.filter(s => !used.has(s.id)), thin = links.filter(i => text(i.description).length < 15), noOwner = links.filter(i => !/\bown(s|er|ed)?\b/i.test(text(i.description)));
    const label = i => `${subs.find(s => s.id === i.aId)?.name ?? "?"} and ${subs.find(s => s.id === i.bId)?.name ?? "?"}`;
    return [
      row(subs.length >= 4, `You have ${subs.length} groups.`, `You have ${subs.length} of 4 groups.`),
      row(subs.length > 0 && !bare.length, "Every group says what its job is.", subs.length ? `Say what the job is for: ${names(bare, s => s.name)}.` : "Give each group a name and a job."),
      row(links.length >= 3, `You have ${links.length} connections.`, `You have ${links.length} of 3 connections. Click a square in the N² Diagram to add one.`),
      row(subs.length > 0 && !alone.length, "Every group is connected to another one.", subs.length ? `Nothing connects to: ${names(alone, s => s.name)}. Is that right?` : "Connect the groups."),
      row(links.length > 0 && !thin.length, "Every connection says what crosses it.", links.length ? `Say what crosses between: ${names(thin, label)}.` : "Say what crosses each connection: power, a signal, a force or data."),
      row(links.length > 0 && !noOwner.length, "Every connection names an owner.", links.length ? `Name the owner of: ${names(noOwner, label)}. Write "Owner:" and the group.` : "Name one owner for each connection."),
      row(links.some(i => /\bstop/i.test(text(i.description))), "Someone owns the stop signal.", "Nobody has the stop signal yet. Which connection carries it?")
    ];
  },
  shares(d) {
    const { kids, planned, stop } = read(d), shares = stop ? kids(stop.id) : [], times = shares.map(timeOf), sum = times.reduce((a, b) => a + (b ?? 0), 0), noTime = shares.filter((_, i) => times[i] === null), said = Math.round(sum * 1000) / 1000;
    const TRADES = [["role-software-design", "software"], ["role-electrical", "electrical"], ["role-mechanical", "mechanical"]], missing = TRADES.filter(([id]) => !shares.some(r => r.ownerRoleId === id)).map(([, n]) => n);
    const software = shares.find(r => r.ownerRoleId === "role-software-design"), code = software ? kids(software.id) : [], unplanned = [...shares, ...code].filter(r => !planned.has(r.id));
    return [
      row(shares.length >= 3, `The stop is split into ${shares.length} shares.`, stop ? `The stop has ${shares.length} of 3 shares. Pick the stop requirement as the parent of each one.` : "I can't find the stop requirement. Go back to chapter 2 and add it."),
      row(shares.length > 0 && !noTime.length, "Every share has a time.", shares.length ? `Add a time, with the unit seconds, to: ${names(noTime, r => r.statement)}.` : "Give each share a time in seconds."),
      row(shares.length >= 3 && !noTime.length && sum <= LIMIT + 1e-9, `The shares add up to ${said} seconds. That fits.`, shares.length ? `The shares add up to ${said} seconds${noTime.length ? " so far" : ""}. The limit is 0.5.` : "The shares must add up to 0.5 seconds or less."),
      row(!missing.length, "Each design engineer owns a share.", `Pick an owner for the ${missing.join(", ")} share. The owner is under "More about this requirement".`),
      row(code.length >= 2, `The software share has ${code.length} software requirements under it.`, software ? `The software share has ${code.length} of 2 requirements under it.` : "First, make the software design engineer the owner of one share. Then add two requirements under it."),
      row(shares.length > 0 && !unplanned.length, "Every share has a planned check.", shares.length ? `Plan a check for: ${names(unplanned, r => r.statement)}.` : "Plan a check for each share.")
    ];
  }
};
export const WORK_CHECKS = Object.keys(CHECKS);

/** What the file says about one chapter: { error } when it is the wrong file, else { done, rows: [{ ok, text }] }. */
export function checkWork(raw, chapter) {
  let d;
  try { d = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { return { error: "I can't read that file. Choose the file that the Workbench saved when you pressed Export JSON." }; }
  if (!Array.isArray(d?.requirements) || !Array.isArray(d?.logicalSubsystems)) return { error: "That is not a data file from the Workbench. Press Export JSON there, and choose the file it saves." };
  if (!d.requirements.some(r => r?.id === NEED)) return { error: "That file holds a different project. This page only checks the Pump Test Stand." };
  const rows = CHECKS[chapter](d);
  return { rows, done: rows.every(r => r.ok) };
}
