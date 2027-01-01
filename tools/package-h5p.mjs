#!/usr/bin/env node
// Writes the courses as H5P content (.h5p files), beside the SCORM packages.
//   node tools/package-h5p.mjs [--track track-id] [--out packages/name] [--overlay file]
// Without --track: packages/se-quest-academy-h5p.zip, holding one .h5p per course (courses/) and one per lesson (lessons/), and a README.
// With --track: packages/se-quest-academy-<track>.h5p, one file to upload as one activity for that course.
//
// Same pattern as ipb_viz's Training center: content only. The H5P libraries (H5P.Column, H5P.AdvancedText, H5P.MultiChoice) are not in
// the files; the platform supplies them (Moodle, WordPress, Drupal and Lumi install them from the H5P hub). Unlike the SCORM package, this
// is not the quest app: it is the lessons' text and knowledge checks, the bosses as two questions each, and the capstone brief, as native
// H5P the platform scores. Rate-it exercises are shown as worked examples and are not scored. Progress, XP, the board and the Workbench
// check stay in the app and its SCORM package.
// Not yet tried in any H5P platform or Moodle. Try it in the target Moodle before relying on it.
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve, relative, dirname } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { loadBundle } from "./build.mjs";
import { zip } from "./zip.mjs";
import { parseBlocks, parseInline } from "../engine/markdown.js";
import { resolveTokens } from "../engine/tokens.js";

const root = join(fileURLToPath(import.meta.url), "..", "..");

/** Library versions as their library.json files on the H5P project's GitHub had them on 2027-01-01 (H5P.Column 1.22.0, AdvancedText 1.1.21, MultiChoice 1.16.27). */
export const H5P_LIBRARIES = { column: ["H5P.Column", 1, 22], text: ["H5P.AdvancedText", 1, 1], choice: ["H5P.MultiChoice", 1, 16] };
const lib = k => `${H5P_LIBRARIES[k][0]} ${H5P_LIBRARIES[k][1]}.${H5P_LIBRARIES[k][2]}`;
const dep = k => ({ machineName: H5P_LIBRARIES[k][0], majorVersion: H5P_LIBRARIES[k][1], minorVersion: H5P_LIBRARIES[k][2] });

/** A metadata title is plain text: no Markdown, no angle brackets. */
const plain = s => String(s).replace(/\*\*/g, "").replace(/[<>]/g, "").slice(0, 255);
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Writes H5P content for one bundle. tokens: overlay values for {{pdkm:...}} (none: the public fallbacks). */
export function createH5p(bundle, { tokens = {} } = {}) {
  const T = s => resolveTokens(s, tokens);
  const byId = new Map();
  for (const k of ["lessons", "exercises", "quests"]) for (const d of bundle[k]) byId.set(d.id, d);

  // Text goes through the same Markdown subset as the app, escaped, into the tags H5P.AdvancedText keeps (p, br, h2, h3, ul, ol, li, strong).
  // H5P.AdvancedText drops tables, so a table becomes a list: one line per row, its first cell in bold.
  const inline = s => parseInline(T(s)).map(x => x.bold ? `<strong>${esc(x.text)}</strong>` : esc(x.text)).join("");
  const CALLOUT = { good: "Good", bad: "Not good", note: "Note", warn: "Watch out" };
  const md = text => parseBlocks(text).map(b => {
    if (b.type === "h") return `<h3>${inline(b.text)}</h3>`;
    if (b.type === "ul" || b.type === "ol") return `<${b.type}>${b.items.map(i => `<li>${inline(i)}</li>`).join("")}</${b.type}>`;
    if (b.type === "table") return `<ul>${b.rows.map(r => `<li><strong>${inline(r[0] ?? "")}</strong>${r.slice(1).map((c, i) => `<br>${inline(b.head[i + 1] ?? "")}: ${inline(c)}`).join("")}</li>`).join("")}</ul>`;
    if (b.type === "callout") return `<p><strong>${CALLOUT[b.tone]}:</strong> ${inline(b.text)}</p>`;
    return `<p>${inline(b.text)}</p>`;
  }).join("");

  // Sub-content ids: UUID-shaped, the same on every build, and different in every file (owner id, then the item's number).
  const uuid = (owner, n) => { const h = createHash("sha1").update(`${owner}|${n}`).digest("hex"); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`; };
  function column(owner) {
    let n = 0; const items = [];
    const push = (k, params, title) => items.push({ content: { library: lib(k), params, subContentId: uuid(owner, ++n), metadata: { contentType: k === "text" ? "Text" : "Multiple Choice", license: "U", title: plain(title) } }, useSeparator: "auto" });
    return {
      items,
      text: html => push("text", { text: html }, "Text"),
      choice: ({ prompt, choices, answer, why = "", wrong = "" }) => push("choice", {
        question: `<p>${inline(prompt)}</p>`,
        answers: choices.map((c, k) => ({ text: `<div>${inline(c)}</div>`, correct: answer.includes(k), tipsAndFeedback: { tip: "", chosenFeedback: answer.includes(k) ? (why ? `<div>${inline(why)}</div>` : "") : (wrong ? `<div>${inline(wrong)}</div>` : ""), notChosenFeedback: "" } })),
        behaviour: { enableRetry: true, enableSolutionsButton: true, enableCheckButton: true, type: answer.length > 1 ? "multi" : "single", singlePoint: answer.length > 1, randomAnswers: true,
          showSolutionsRequiresInput: true, confirmCheckDialog: false, confirmRetryDialog: false, autoCheck: false, passPercentage: 100, showScorePoints: true },
        overallFeedback: [{ from: 0, to: 100 }],
        UI: { checkAnswerButton: "Check", submitAnswerButton: "Submit", showSolutionButton: "Show solution", tryAgainButton: "Retry" }
      }, T(prompt))
    };
  }

  function addLesson(c, l, level = "h2") {
    c.text(`<${level}>${esc(T(l.title))}</${level}><p>About ${l.minutes ?? 5} minute${(l.minutes ?? 5) === 1 ? "" : "s"}.</p>${md(l.body)}`);
    if (l.guidance) c.text(`<h3>Which guide applies: ${inline(l.guidance.topic)}</h3><p>Your contract's work statement decides which one you follow.</p><ul>${l.guidance.options.map(o => `<li><strong>${inline(o.name)}</strong>. ${inline(o.useWhen)}</li>`).join("")}</ul>`);
    if (l.work) c.text(`<h3>Your turn</h3><ol>${l.work.task.map(t => `<li>${inline(t)}</li>`).join("")}</ol>${l.work.paper ? `<p>${inline(l.work.paper)}</p>` : ""}<p>The app can check your Workbench file for this task. That check is not part of the H5P version.</p>`);
    for (const q of l.check?.questions ?? []) c.choice(q);
  }
  function addExercise(c, e) {
    if (e.mode === "knockout") {
      const decoys = (e.decoys ?? []).map(id => byId.get(id)).filter(d => d?.failureMode);
      c.text(`<h3>${esc(T(e.title))}</h3><p>${inline(e.scenario)}</p>`);
      c.choice({ prompt: "What is wrong here?", choices: [e.failureMode.name, ...decoys.map(d => d.failureMode.name)], answer: [0], why: e.failureMode.whyItFails, wrong: "That is not the problem in this story. Read it again." });
      c.choice({ prompt: "How do you fix it?", choices: [e.failureMode.fix, ...decoys.map(d => d.failureMode.fix)], answer: [0], wrong: "That fixes a different problem." });
    } else if (e.mode === "rate-items") {
      // No H5P type among the three here scores a grid against an expert key, so this is a worked example: try it, then read the key.
      const crit = e.criteria.map(k => `${inline(k.label)} (${k.options.map(inline).join(", ")})`).join("; ");
      c.text(`<h3>${esc(T(e.title))}</h3><p>${inline(e.scenario)}</p><p>Rate each line on: ${crit}.</p><ol>${e.items.map(i => `<li>${inline(i.text)}</li>`).join("")}</ol>`
        + `<h3>The expert's ratings</h3><p>Rate the lines yourself first, then compare. This one is not scored here; the app scores it.</p><ol>${e.items.map(i =>
          `<li><strong>${inline(i.text)}</strong><ul>${e.criteria.map(k => `<li>${inline(k.label)}: ${inline(i.expert[k.id])}${i.why?.[k.id] ? `. ${inline(i.why[k.id])}` : ""}</li>`).join("")}</ul>${i.rationale ? `<p>${inline(i.rationale)}</p>` : ""}${i.rewrite ? `<p><strong>Better:</strong> ${inline(i.rewrite)}</p>` : ""}</li>`).join("")}</ol>`);
    } else throw new Error(`exercise ${e.id}: no H5P form for mode "${e.mode}"`);
  }
  function addQuest(c, q) {
    c.text(`<h3>Quest: ${esc(T(q.title))}</h3><p>${inline(q.why)}</p><ol>${q.steps.map(s => `<li>${inline(s.text)}</li>`).join("")}</ol><p>The steps are in this course, in its own order.</p>`);
  }
  const h5pJson = title => ({ title: plain(title), language: "en", defaultLanguage: "en", mainLibrary: H5P_LIBRARIES.column[0], embedTypes: ["div", "iframe"], license: "U",
    preloadedDependencies: [dep("column"), dep("text"), dep("choice")] });
  const h5pFile = (title, c) => zip([{ name: "h5p.json", data: Buffer.from(JSON.stringify(h5pJson(title), null, 1)) },
    { name: "content/content.json", data: Buffer.from(JSON.stringify({ content: c.items }, null, 1)) }]);

  /** One lesson: its text, guidance, the "Your turn" task and its knowledge check. */
  function lesson(l) { const c = column(l.id); addLesson(c, l); return { title: T(l.title), items: c.items, file: h5pFile(T(l.title), c) }; }

  /** One course: every step of every tier in order, then the capstone. The platform's score is every question across the course. */
  function track(t) {
    const c = column(`track-${t.id}`), title = `SE Quest Academy: ${T(t.title)}`;
    c.text(`<h2>${esc(T(t.title))}</h2><p>Who it is for: ${inline(t.audience)}.</p><p>Work down the page. Each lesson ends with its knowledge check, and each boss asks what is wrong and how to fix it.${t.report?.passMark ? ` To pass, aim for ${Math.round(t.report.passMark * 100)} percent of the questions.` : ""}</p>`);
    for (const tier of t.tiers) {
      c.text(`<h2>${esc(T(tier.name))}</h2>`);
      for (const id of tier.steps) {
        const d = byId.get(id);
        if (!d) throw new Error(`track ${t.id}: unknown step "${id}"`);
        if (d.kind === "lesson") addLesson(c, d, "h3");
        else if (d.kind === "exercise") addExercise(c, d);
        else if (d.kind === "quest") addQuest(c, d);
        else throw new Error(`track ${t.id}: no H5P form for step "${id}" (${d.kind})`);
      }
    }
    if (t.capstone) c.text(`<h2>Capstone: ${esc(T(t.capstone.title))}</h2>${md(t.capstone.brief)}<p>This one is for you and your mentor. It is not scored here.</p>`);
    return { title, items: c.items, file: h5pFile(title, c) };
  }
  return { lesson, track };
}

export const README = `H5P content for SE Quest Academy.
courses/  one .h5p per course: every lesson, boss and quest of the course in order, then its capstone.
lessons/  one .h5p per lesson: its text and knowledge check.
Each file is an H5P.Column of H5P.AdvancedText and H5P.MultiChoice. The platform scores the questions.
Rate-it exercises are shown as worked examples and are not scored. The capstone is not scored.
This is not the quest app: XP, the board, saved progress and the Workbench check are in the SCORM package.
The files carry the content only, not the H5P libraries. Upload them to a platform that has, or installs from the H5P hub:
  ${Object.values(H5P_LIBRARIES).map(([n, a, b]) => `${n} ${a}.${b}`).join(", ")} (MIT licensed).
Moodle, WordPress (H5P plugin), Drupal and Lumi install them from the hub on upload.
`;

function main() {
  const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
  const bundle = loadBundle(), trackId = arg("--track");
  const t = trackId && bundle.tracks.find(x => x.id === trackId);
  if (process.argv.includes("--track") && !t) { console.error("--track must be one of: " + bundle.tracks.map(x => x.id).join(", ")); process.exit(2); }
  const tokens = arg("--overlay") ? (JSON.parse(readFileSync(arg("--overlay"), "utf8")).tokens ?? {}) : {};
  const h5p = createH5p(bundle, { tokens });
  const out = resolve(root, arg("--out", t ? `packages/se-quest-academy-${t.id}.h5p` : "packages/se-quest-academy-h5p.zip"));
  mkdirSync(dirname(out), { recursive: true });
  if (t) {
    writeFileSync(out, h5p.track(t).file);
    console.log(`wrote ${relative(root, out)} (H5P, course ${t.id})`);
  } else {
    const entries = [{ name: "README.txt", data: Buffer.from(README) },
      ...bundle.tracks.map(x => ({ name: `courses/${x.id}.h5p`, data: h5p.track(x).file })),
      ...bundle.lessons.map(l => ({ name: `lessons/${l.id}.h5p`, data: h5p.lesson(l).file }))];
    writeFileSync(out, zip(entries));
    console.log(`wrote ${relative(root, out)} (${bundle.tracks.length} courses, ${bundle.lessons.length} lessons, H5P)`);
  }
  if (arg("--overlay")) console.log("built with an overlay: the H5P files now hold program-specific text and must not be committed or published");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
