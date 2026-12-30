// Writes content/lessons/<event>-every-role.json: what each of the ten lifecycle-series roles makes, and needs from
// others, at one review. The table is worked out by the SE Workbench's lifecycle engine from the vendored series and
// CDRL path model (data-schema/vendored/se-workbench), the same source ipb_viz and SETR_Trng use, so the "every role"
// view agrees across the apps. The match to PKM roles stays in data-schema/crosswalk/lifecycle-series.json; learners do not see it.
// Never edit the output by hand: re-run this.
//   node tools/role-lessons.mjs            write the lessons
//   node tools/role-lessons.mjs --check    exit 1 if a written lesson is out of date
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const V = path.join(ROOT, "data-schema", "vendored", "se-workbench");
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const L = await import(pathToFileURL(path.join(V, "lifecycle.mjs")).href);
const S = read(path.join(V, "series.json")), M = read(path.join(V, "cdrl-model.json")), VENDOR = read(path.join(V, "VENDOR.json"));
const X = read(path.join(ROOT, "data-schema", "crosswalk", "lifecycle-series.json"));

// Hand-written per review: the title, order in its group, and a short knowledge check. The table and the gap note are generated.
const LESSONS = {
  SRR: { title: "Every role at the SRR", order: 15, checks: [
    ["At the SRR, who brings the system specification?", ["The systems engineer", "The sustainment team", "Nobody"], 0, "The systems engineer also brings the first interface requirements and the traceability matrix."],
    ["Why does test and evaluation come to a review about requirements?", ["To run the first tests", "They don't", "To check that every requirement can be tested"], 2, "A requirement nobody can test is cheapest to fix now."],
    ["Sustainment brings the first draft of its plan to the SRR. Why so early?", ["The plan is approved at the SRR", "So the need for easy repair gets into the requirements", "They write the system specification too"], 1, "If nobody writes down that the system must be easy to repair, nobody will design it that way. The plan is approved at the PDR."]] },
  SFR: { title: "Every role at the SFR", order: 18, checks: [
    ["At the SFR, which of the systems engineer's documents is approved?", ["The system design description", "The interface requirements", "The interface design description"], 1, "The two design descriptions are only first drafts here."],
    ["Why do mechanical, electrical and software people all come to the SFR?", ["To show the board their finished drawings", "To pick the suppliers for each of the parts", "To agree which jobs are theirs, and how they connect"], 2, "They are the owners. They must agree before they start to design."],
    ["A role brings only one small draft to the SFR. What should you do?", ["Ask what jobs it needs the system to do, and invite it", "Leave it out until it has more documents due", "Give it more documents to write, so it stays busy"], 0, "Support, repair and storage are jobs too. If nobody asks, nobody owns them."]] },
  SSR: { title: "Every role at the SSR", order: 15, checks: [
    ["At the SSR, who needs the software requirements besides the software team?", ["Nobody until the PDR", "Systems, test and safety, among others", "Only the customer"], 1, "Test plans their checks from them, safety checks the safety levels, and systems checks the allocation."],
    ["Where does this table come from?", ["The shared lifecycle series, so other training apps show the same thing", "It was written by hand for this course", "From the contract"], 0, "It is worked out from the same model the Workbench and the other training apps use."],
    ["A role has nothing to make at a review. What should you do?", ["Leave them out of the review", "Check what they need from others, and invite them to check it", "Give them a document to write"], 1, "Reading what you need is work too. Catching a gap early is cheap."]] },
  PDR: { title: "Every role at the PDR", order: 15, checks: [
    ["At the PDR, which documents does the software engineer finalize?", ["The software design and database design", "The software requirements and interface design", "The software test report"], 1, "The software design is still a draft here. It becomes final at the CDR."],
    ["Why do so many roles need the system design description at the PDR?", ["Their own designs and analyses build on it", "It is the longest document", "It replaces their own documents"], 0, "Hardware, software, safety and sustainment all work from the same chosen design."],
    ["Safety's failure analysis is only a draft at the PDR. Who still needs it now?", ["Nobody until it is final", "Only the customer", "Sustainment, to start planning support and repair"], 2, "A first failure analysis already shows what will break and need support."]] },
  CDR: { title: "Every role at the CDR", order: 12, checks: [
    ["At the CDR, which role finalizes the drawings and parts lists?", ["Test and evaluation", "The mechanical, electrical and harness engineers", "Sustainment"], 1, "The drawings are the build-to package. The designers who own them finalize them."],
    ["Why does sustainment take part in the CDR?", ["To write the test procedures", "To check the design can be supported: spares, tools, manuals", "They don't"], 1, "The design is about to be frozen. Support problems are cheaper to fix now."],
    ["What should a role do with its \"Needs\" column?", ["Ignore it until production", "Confirm each item is at the state it needs, and raise a finding if not", "Write the documents itself"], 1, "A mismatch between what one role makes and what another needs is a finding."]] },
  TRR: { title: "Every role at the TRR", order: 12, checks: [
    ["At the TRR, which document does test and evaluation finalize?", ["The test descriptions (procedures)", "The drawings", "The failure summary"], 0, "The procedures must be final before formal testing starts."],
    ["Sustainment drafts the technical manuals for the TRR. What else should they check?", ["Nothing. They can skip it", "Is the test equipment the same as the field will use?", "The software design, line by line"], 1, "Draft manuals and field equipment let the tests show what a real repair is like."],
    ["Which document gets its first draft at the TRR?", ["The software version description", "The system requirements", "The test plan"], 0, "The first time a specific software build is tied to evidence is the first formal test."]] },
  SVR_FCA: { title: "Every role at the SVR/FCA", order: 12, checks: [
    ["What do most roles finalize at the SVR/FCA?", ["The drawings", "The audit record for their part", "The test plan"], 1, "Each owner signs the audit record that shows their part meets its requirements."],
    ["Which report becomes final here, with no draft before it?", ["The software test report", "The software design", "The interface specification"], 0, "It reports what happened in testing, so there is nothing to draft ahead of time."],
    ["Sustainment only updates its plan here. Where do they belong?", ["Nowhere until the field", "On the audit team, checking that maintenance was shown on real hardware", "Writing the test report"], 1, "Maintainability must be shown, not only predicted. Sustainment should see it done."]] },
  PRR_PCA: { title: "Every role at the PRR and PCA", order: 11, checks: [
    ["Who finalizes the software product specification here?", ["The test team", "The software engineer", "The program manager"], 1, "It locks the software and its papers with the rest of the product."],
    ["Test and evaluation has no document due. What is their part?", ["To check that the test for each finished unit is good", "To write all the build steps for the shop floor", "Nothing, so they can stay at home this time"], 0, "They know best which mistakes a short test can find."],
    ["Which document does the sustainment team finalize here?", ["The drawings", "The audit record", "The spare parts data"], 2, "The shops that use the system need the right spares from the first day."]] },
};
const GROUP = { SRR: "SRR", SFR: "SFR", SSR: "SSR", PDR: "PDR", CDR: "CDR", TRR: "TRR", SVR_FCA: "SVR", PRR_PCA: "PRR" };
const EV = Object.fromEntries(X.gates.map((g) => [g.gate, g.setrEvents[0]]));
// A recorded course decision beats the model: the catalog says how far along those documents are at a review.
const DECIDED = new Map(read(path.join(ROOT, "reference", "cdrl", "did-catalog.json")).documents.flatMap((d) => (d.decided ?? []).map((x) => [x.event + "/" + d.id, x.state])));
for (const [k, state] of DECIDED) {   // a decision can also put a document at a review where the model has none
  const [at_event, id] = k.split("/"), n = M.nodes.find((x) => x.id === id);
  if (n?.maturity_states && !n.maturity_states.some((s) => s.at_event === at_event)) n.maturity_states.unshift({ state, at_event });
}
// Some documents go through their stages twice: once for the whole system, once for each item. Say both when they differ.
const ORDER = S.gates.flatMap((g) => g.events), LEVELS = { SYSTEM: "whole system", CONFIGURATION_ITEM: "each item" };
function byLevel(id, gate) {
  const lv = M.nodes.find((x) => x.id === id)?.maturity_states_by_level; if (!lv) return null;
  const last = Math.max(...S.gates.find((g) => g.id === gate).events.map((e) => ORDER.indexOf(e)));
  const now = Object.entries(lv).map(([k, xs]) => [LEVELS[k], xs.filter((s) => ORDER.includes(s.at_event) && ORDER.indexOf(s.at_event) <= last).pop()?.state.toLowerCase()]).filter(([, s]) => s);
  return new Set(now.map(([, s]) => s)).size > 1 ? now.map(([k, s]) => `${s} for the ${k}`.replace("the each", "each")).join(", ") : now[0]?.[1] ?? null;
}
const WORD = { EARLY: "due early, no set review" };
const stateOf = (x, gate) => { const lv = byLevel(x.id, gate); if (lv) return lv; const s = DECIDED.get(gate + "/" + x.id) ?? x.state; return s ? WORD[s] ?? s.toLowerCase() : null; };
const cell = (xs, gate) => xs.length ? xs.map((x) => { const s = stateOf(x, gate); return s ? `${x.title} (${s})` : x.title; }).join("; ") : "Nothing due";
const plain = (s) => s.replace(/\s+/g, " ").replace(/\|/g, "/").trim();

function lesson(gateId) {
  const g = S.gates.find((x) => x.id === gateId), cfg = LESSONS[gateId], ev = EV[gateId];
  const rows = S.personas.map((p) => { const v = L.personaAtGate(M, S, gateId, p.id); return `| ${plain(p.title)} | ${plain(cell(v.makes, gateId))} | ${plain(cell(v.needs, gateId))} |`; });
  const gaps = L.gaps(M, S).filter((x) => x.gate === gateId).map((x) => S.personas.find((p) => p.id === x.persona).title.toLowerCase());
  const body = [
    `A review is not one team's event. This table shows what each of the ten roles in the lifecycle series makes at this review, and what it needs from the others. It is worked out from the same model the SE Workbench and the other training apps use, so they all show the same thing.`,
    `> note: The question this review answers: ${g.question}`,
    `## Who makes what`,
    [`| Role | Makes | Needs from others |`, ...rows].join("\n"),
    `${g.events.length > 1 && gateId !== "SVR_FCA" ? "One table covers both reviews. It shows each document as it stands after the second one. " : ""}The words in brackets say how far along each document is: draft, final or update. A document with no word after it is needed later, or has no set stages.`,
    `> note: Mechanical, electrical and harness engineers show the same list. They share one set of hardware papers, and each one writes their own part.`,
    gaps.length ? `> warn: In the model, ${gaps.join(" and ")} ${gaps.length > 1 ? "have" : "has"} nothing due at this review. That does not mean they can skip it. Check what they need, and invite them.` : null,
    `## How to use it`,
    `1. Before the review, each lead reads their "Needs" column and checks every item is ready.\n2. A mismatch between what one role makes and what another needs is a finding.\n3. Swap roles for an exercise: let someone from another team rate your work.`,
  ].filter(Boolean).join("\n\n");
  return {
    kind: "lesson", id: `${ev.replace(/^setr-/, "")}-every-role`, title: cfg.title, group: GROUP[gateId], order: cfg.order, minutes: 6,
    concepts: ["lifecycle-roles"], body,
    steps: [{ type: "read", text: "Read the lesson and find your own role." }, { type: "check", text: "Answer the knowledge check.", ref: `${ev.replace(/^setr-/, "")}-every-role` }],
    check: { passMark: 0.67, questions: cfg.checks.map(([prompt, choices, a, why], i) => ({ id: `q${i + 1}`, prompt, choices, answer: [a], why })) },
    meta: { classification: "public", contentVersion: "0.1.0", pkmEntityModelVersion: "0.25.0",
      origin: `Generated by tools/role-lessons.mjs from the lifecycle series ${S.format} v${S.version} (SE Workbench @${VENDOR.commit.slice(0, 7)}); do not edit` },
  };
}

const check = process.argv.includes("--check"), stale = [];
for (const gateId of Object.keys(LESSONS)) {
  const d = lesson(gateId), f = path.join(ROOT, "content", "lessons", `${d.id}.json`), text = JSON.stringify(d, null, 2) + "\n";
  if (check) { if (!fs.existsSync(f) || fs.readFileSync(f, "utf8") !== text) stale.push(path.relative(ROOT, f)); }
  else { fs.writeFileSync(f, text); console.log(`wrote ${path.relative(ROOT, f)}`); }
}
if (check) { if (stale.length) { console.log(`out of date (run node tools/role-lessons.mjs): ${stale.join(", ")}`); process.exit(1); } console.log("role lessons up to date"); }
