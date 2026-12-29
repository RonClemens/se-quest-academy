// Joins the DID catalog (reference/cdrl/did-catalog.json) with the vendored SE Workbench CDRL model.
// The model says at which review a document is a draft, final or updated. It does not say entry or exit, so one rule turns
// its own state meanings into both (see docs/CDRL-DID.md):
//   A course decision in the catalog (`decided`) adds to the model's state. APPROVED and UPDATE replace it: the document was approved earlier than the model says.
//   (words: entryExit in engine/cdrl.js)
//   DRAFT  = sent in for review before the event  -> entry: draft in hand        exit: comments settled
//   FINAL  = approved at the event                -> entry: ready to approve     exit: approved
//   UPDATE = kept in step after approval          -> entry: current version      exit: still current
//   APPROVED = a course decision, not a model state: approved before the review starts -> entry: already approved   exit: still current
import { readFileSync } from "node:fs";
import { maturityByEvent, eventIds } from "../data-schema/vendored/se-workbench/lifecycle.mjs";

const read = p => JSON.parse(readFileSync(new URL("../" + p, import.meta.url), "utf8"));
/** A model event -> the PKM reviews it covers. SVR_FCA is one stop in the model; PKM calls it the SVR. */
export const EVENTS = { ASR: "setr-asr", SRR: "setr-srr", SFR: "setr-sfr", SSR: "setr-ssr", PDR: "setr-pdr", CDR: "setr-cdr", TRR: "setr-trr", SVR_FCA: "setr-svr", PRR: "setr-prr", PCA: "setr-pca", ISR: "setr-isr" };
export const LEVEL = { SYSTEM: "whole system", CONFIGURATION_ITEM: "each item" };

/** { <event>: ["DRAFT", "FINAL"] }: like maturityByEvent, but keeps both states when a document goes from draft to final at one event. */
export function statesByEvent(model, node) {
  const out = Object.fromEntries(Object.entries(maturityByEvent(model, node)).map(([e, s]) => [e, [s]]));
  for (const s of node.maturity_states ?? []) if (out[s.at_event] && !out[s.at_event].includes(s.state)) out[s.at_event].unshift(s.state);
  delete out.ISR;   // the model's confirmation status says ISR carries no contract documents on purpose
  return out;
}

const PACE = s => !/^(every SETR|every subsequent SETR)/i.test(s.at_event);
/** What each document is written from, what is written from it, and how many are in the end. Only "built from" links count, not "informs". */
export function family(nodes) {
  const from = new Map(nodes.map(n => [n.id, (n.derived_from ?? []).map(d => d.parent)])), feeds = id => nodes.filter(n => from.get(n.id).includes(id)).map(n => n.id);
  const reach = id => { const found = new Set(), next = [id]; while (next.length) for (const k of feeds(next.pop())) if (k !== id && !found.has(k)) { found.add(k); next.push(k); } return found.size; };
  return id => from.has(id) ? { from: from.get(id), feeds: feeds(id), reach: reach(id) } : null;
}

export function buildCdrls(model = read("data-schema/vendored/se-workbench/cdrl-model.json"), catalog = read("reference/cdrl/did-catalog.json")) {
  const known = new Set(eventIds(model)), nodes = new Map(model.nodes.map(n => [n.id, n])), changes = new Map(model.change_request_mechanisms.objects.map(n => [n.id, n])), rows = [];
  const purposes = read("data-schema/vendored/se-workbench/cdrl-purposes.json").cdrls, kin = family(model.nodes), abbrOf = id => catalog.documents.find(d => d.id === id)?.abbr ?? id;
  for (const d of catalog.documents) {
    const k = d.added ? null : kin(d.id), about = k ? { purpose: purposes[d.id].purpose, whyHere: purposes[d.id].why_here, from: k.from.map(abbrOf), feeds: k.feeds.map(abbrOf), reach: k.reach } : {};
    const n = d.added ? null : nodes.get(d.id), levels = n?.maturity_states_by_level;
    const src = n ?? (d.added ? null : changes.get(d.id));
    if (!d.added && !src) throw new Error(`${d.id} is not in the CDRL model`);
    const { added, decided, split, sources, ...base } = d;
    const row = (id, level, node, from) => {
      const at = node ? statesByEvent(model, node) : {}, order = eventIds(model);
      if (from) for (const e of order.slice(0, order.indexOf(from))) delete at[e];
      for (const x of decided ?? []) at[x.event] = ["APPROVED", "UPDATE"].includes(x.state) ? [x.state] : [...new Set([...(at[x.event] ?? []), x.state])];
      rows.push({ ...base, ...about, id, ...(level ? { level } : {}), origin: added ? "added" : "model", at,
        ...(decided ? { decided: decided.map(x => x.event) } : {}), ...(src?.did_version_update ? { version: { change: src.did_version_update.change, from: src.did_version_update.from.match(/^DI-[A-Z]+-\d+[A-Z]?/)?.[0] ?? null } } : {}),
        // A pace that is not a review: a milestone, a safety board, or "as needed"
        other: (node?.maturity_states ?? []).filter(s => !known.has(s.at_event) && PACE(s)).map(s => ({ state: s.state, when: s.at_event })),
        sources: (sources ?? []).map(s => { const c = catalog.sources.find(x => x.id === s); if (!c) throw new Error(`${d.id}: unknown source ${s}`); return c.citation; }) });
    };
    // One document in the model, listed once for each kind of connection because their first drafts differ
    if (split) for (const x of split) row(`${d.id}-${x.id}`, x.level, n, x.from);
    else if (levels) for (const [k, states] of Object.entries(levels)) row(`${d.id}-${k}`, LEVEL[k], { maturity_states: states }); else row(d.id, null, n);
  }
  const events = eventIds(model).map(id => ({ id, setr: EVENTS[id], abbr: id.replace("_", "/"), name: model.lifecycle_lanes.setr_events.find(e => e.id === id).name, due: rows.filter(r => r.at[id]).length }));
  const dids = { base: catalog.recordUrl, records: Object.fromEntries(catalog.records.map(({ did, ...r }) => [did, r])) };
  return { events, groups: catalog.groups, rows, checkedOn: catalog.checkedOn, dids };
}
