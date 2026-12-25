// lifecycle-series/1 engine: pure, dependency-free ES module, shared by every app in the series (vendored, never edited
// in place: Architecture Guidance section 6). Reads the series (series.json) and the CDRL path model
// (docs/cdrl-path/cdrl-did-data-model.json) and answers, for any gate and persona: what they make there (the CDRLs
// of their lines with a maturity at that gate), what they need from other personas (the CDRLs those derive from or are
// influenced by), and who uses their work next (the CDRLs theirs influence). No program data: it only reads the two files.

export const SERIES_FORMAT = "lifecycle-series/1";

/** The model's SETR events in order, as ids. */
export const eventIds = (model) => model.lifecycle_lanes.setr_events.map((e) => e.id);

/** A node's maturity at each SETR event: { <event>: "DRAFT" | "FINAL" | "UPDATE" }. Exact events are taken as given;
 *  "every SETR through X" and "every subsequent SETR event" fill the events after the last exact one; anything else
 *  (milestones, boards, "as needed") is a marker, not a SETR maturity. */
export function maturityByEvent(model, node) {
  const E = eventIds(model), out = {};
  let last = -1;
  const states = node.maturity_states && node.maturity_states.length ? node.maturity_states
    : [node.drafted_at && { state: "DRAFT", at_event: node.drafted_at }, node.baselined_at && { state: "FINAL", at_event: String(node.baselined_at).split(" ")[0] }].filter(Boolean);
  for (const ms of states) {
    const at = String(ms.at_event || ""), i = E.indexOf(at);
    if (i >= 0) { out[at] = ms.state; last = Math.max(last, i); continue; }
    const thru = at.match(/^every SETR through (\w+)/i), after = /^every subsequent SETR/i.test(at);
    if (thru || after) {
      const end = thru ? E.indexOf(thru[1]) : E.length - 1;
      for (let k = last + 1; k <= end && k >= 0; k++) if (!out[E[k]]) out[E[k]] = ms.state;
      if (end > last) last = end;
    }
  }
  return out;
}

/** The persona ids that own a node (a persona owns the nodes on its lines). */
export const ownersOf = (series, node) => series.personas.filter((p) => node.domains.some((d) => p.lines.includes(d))).map((p) => p.id);

const nodeMap = (model) => new Map(model.nodes.map((n) => [n.id, n]));
const parentsOf = (n) => [...new Set([...(n.derived_from || []).map((d) => d.parent), ...(n.influenced_by || [])])];

/** A node's maturity at a gate: its state at the gate's last event that has one. */
export function stateAtGate(model, node, gate) {
  const m = maturityByEvent(model, node); let s = null;
  for (const e of gate.events) if (m[e]) s = m[e];
  return s;
}
/** The latest maturity a node has reached by a gate (so a parent "needed" at CDR shows FINAL if it was finalised at SFR). */
export function stateByGate(model, node, gate) {
  const E = eventIds(model), m = maturityByEvent(model, node), end = Math.max(...gate.events.map((e) => E.indexOf(e)));
  let s = null; for (let k = 0; k <= end; k++) if (m[E[k]]) s = m[E[k]];
  return s;
}

/** One persona at one gate: { gate, persona, makes, needs, handsOn }. Each entry { id, title, state, owners }. */
export function personaAtGate(model, series, gateId, personaId) {
  const gate = series.gates.find((g) => g.id === gateId), p = series.personas.find((x) => x.id === personaId);
  if (!gate || !p) throw new Error(`unknown gate or persona: ${gateId} / ${personaId}`);
  const nodes = nodeMap(model), mine = (n) => n.domains.some((d) => p.lines.includes(d));
  const entry = (n, state) => ({ id: n.id, title: n.title, state, owners: ownersOf(series, n) });
  const makes = model.nodes.filter((n) => mine(n) && stateAtGate(model, n, gate)).map((n) => entry(n, stateAtGate(model, n, gate)));
  const seen = new Set(), needs = [], handsOn = [], seenOut = new Set();
  for (const m of makes) {
    const n = nodes.get(m.id);
    for (const pid of parentsOf(n)) { const q = nodes.get(pid); if (q && !mine(q) && !seen.has(pid)) { seen.add(pid); needs.push(entry(q, stateByGate(model, q, gate))); } }
    for (const cid of n.influences || []) { const q = nodes.get(cid); if (q && !mine(q) && !seenOut.has(cid)) { seenOut.add(cid); handsOn.push(entry(q, stateByGate(model, q, gate))); } }
  }
  return { gate, persona: p, makes, needs, handsOn };
}

/** Every persona at one gate. */
export const gateView = (model, series, gateId) => series.personas.map((p) => personaAtGate(model, series, gateId, p.id));
/** One persona through every gate. */
export const personaJourney = (model, series, personaId) => series.gates.map((g) => personaAtGate(model, series, g.id, personaId));
/** The CM baselines set at a gate. */
export const baselinesAt = (model, gate) => (model.lifecycle_lanes.cm_baselines || []).filter((b) => gate.events.includes(b.established_at));
/** A line's plain-language framing (domain_content), for a persona's "why my work matters" text. */
export const lineFraming = (model, lineId) => ({ role: model.domain_content?.role_framing_paragraphs?.[lineId] || "", blurb: model.domain_content?.contribution_blurbs?.[lineId] || "" });

/** Checks the series against the model; returns a list of problems (empty when sound). */
export function validate(model, series) {
  const errs = [], E = new Set(eventIds(model)), L = new Set(model.lines.map((l) => l.id));
  if (series.format !== SERIES_FORMAT) errs.push(`format is ${series.format}, expected ${SERIES_FORMAT}`);
  const ids = (xs) => xs.map((x) => x.id);
  for (const [k, xs] of [["gates", series.gates], ["personas", series.personas], ["apps", series.apps], ["rules", series.rules]]) if (new Set(ids(xs)).size !== xs.length) errs.push(`duplicate ${k} id`);
  const order = [...E]; let prev = -1;
  for (const g of series.gates) {
    for (const e of g.events) if (!E.has(e)) errs.push(`gate ${g.id}: unknown event ${e}`);
    const i = Math.min(...g.events.map((e) => order.indexOf(e))); if (i <= prev) errs.push(`gate ${g.id} is out of lifecycle order`); prev = Math.max(...g.events.map((e) => order.indexOf(e)));
    for (const f of ["question", "service"]) if (!g[f]) errs.push(`gate ${g.id}: no ${f}`);
    if (!g.thread || !g.thread.column) errs.push(`gate ${g.id}: no thread column`);
    if (!(g.entry || []).length || !(g.exit || []).length) errs.push(`gate ${g.id}: entry and exit criteria needed`);
  }
  for (const p of series.personas) { if (!p.lines.length) errs.push(`persona ${p.id}: no lines`); for (const l of p.lines) if (!L.has(l)) errs.push(`persona ${p.id}: unknown line ${l}`); }
  for (const l of L) if (!series.personas.some((p) => p.lines.includes(l))) errs.push(`line ${l} has no persona`);
  return errs;
}

/** Where a persona has no CDRL due at a gate: [{ gate, persona }]. Not an error: it shows where the series' service
 *  thread and the apps' own content must carry the persona (for example sustainment before PDR, or everyone at ISR),
 *  and where the CDRL model may be missing an artifact. */
export const gaps = (model, series) => series.gates.flatMap((g) => gateView(model, series, g.id).filter((v) => !v.makes.length).map((v) => ({ gate: g.id, persona: v.persona.id })));
