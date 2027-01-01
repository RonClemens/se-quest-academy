#!/usr/bin/env node
// Bundles content + engine + app into dist/ as plain static files (no server-side code, no outside hosts).
//   node tools/build.mjs [--overlay path/to/overlay.json] [--track track-id]
// --track makes a build for one course: the LMS hears "completed" when that track is done. All content stays in.
//   node tools/build.mjs --site     the public website (GitHub Pages): the same app with a draft note. Never takes an overlay.
//   node tools/build.mjs --review   writes dist-review/ instead: the app plus the Guide / Test panel (review/). For reviewers only, never for an LMS.
// dist/ works from a static server, from a SCORM/HTML5 package, and (content.js is a classic script) from file://.
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildCdrls } from "./cdrl.mjs";
import { COURSES } from "../engine/board.js";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const read = p => JSON.parse(readFileSync(join(root, p), "utf8"));

function* walk(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (extname(p) === ".json" && !n.startsWith("_")) yield p;
  }
}

export function loadBundle() {
  const docs = [];
  for (const dir of ["content", "reference"]) for (const f of walk(join(root, dir))) docs.push(JSON.parse(readFileSync(f, "utf8")));
  const of = k => docs.filter(d => d.kind === k).sort((a, b) => a.id.localeCompare(b.id));
  const pkm = read("data-schema/vendored/pkm/setr-events.json");
  const order = [...pkm.events].sort((a, b) => a.sequence - b.sequence).map(e => e.abbr);   // courses in review order; PRR and PCA share a number, and keep the order PKM lists them in
  const groups = [...COURSES.map(c => c.abbr), ...order], seq = l => (groups.indexOf(l.group) + 1) || 999;
  return {
    concepts: of("concept"), lessons: of("lesson").sort((a, b) => seq(a) - seq(b) || (a.order ?? 999) - (b.order ?? 999)), quests: of("quest"), exercises: of("exercise"), tracks: of("track"),
    setrReference: of("setr-event"),
    cdrls: buildCdrls(),
    program: of("program")[0],
    skills: of("competencies")[0],
    roles: read("data-schema/vendored/se-workbench/series.json").personas.map(({ id, title, who }) => ({ id, title, who })),
    pkmSetrEvents: pkm.events,
    workbenchTabs: read("data-schema/workbench-tabs.json").tabs,
    arenaApps: read("data-schema/arena-apps.json").apps,
    config: read("engine/config.json"),
    slots: read("content/_slots.json"),
    versions: read("data-schema/PKM_VERSIONS.json")
  };
}

/** The page keeps its strict policy in every other build. Here the host of the review copy supplies its own. */
function addReviewPanel(dist) {
  let build = "unknown"; try { build = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).trim(); } catch { /* not a clone */ }
  cpSync(join(root, "review"), join(dist, "review"), { recursive: true, filter: s => !s.endsWith(".json") });
  writeFileSync(join(dist, "review", "data.js"), "window.SEQA_REVIEW = " + JSON.stringify({ build, focus: read("review/focus.json"), features: read("review/features.json") }) + ";\n");
  const page = join(dist, "index.html");
  const html = readFileSync(page, "utf8")
    .replace(/ *<meta http-equiv="Content-Security-Policy"[^>]*>\n/, "")
    .replace("<title>SE Quest Academy</title>", '<title>SE Quest Academy review</title>\n  <meta name="claude:search" content="Review copy of the SE Quest Academy training app: systems engineering lessons, quests and exercises, with a Guide / Test side panel. A reviewer picks text in a lesson, suggests a new version, and records whether each item is right.">')
    .replace('<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="style.css">\n  <link rel="stylesheet" href="review/review.css">')
    .replace('<script type="module" src="main.js"></script>', '<script src="review/data.js"></script>\n  <script type="module" src="main.js"></script>\n  <script type="module" src="review/review.js"></script>');
  if (html.includes("Content-Security-Policy") || !html.includes("review/review.js")) { console.error("app/index.html changed: update addReviewPanel"); process.exit(2); }
  writeFileSync(page, html);
}

/** The public site is the plain app with a note on it, which links to the package preview (tools/build-preview.mjs; the Pages workflow adds it). The page keeps its strict policy. */
function addSiteNote(dist) {
  const page = join(dist, "index.html"), before = readFileSync(page, "utf8");
  const html = before.replace('  <main id="view"', '  <p class="sitenote"><strong>Draft.</strong> No expert has reviewed these lessons yet. The examples are made up. Your progress stays in this browser. <a href="preview/">Try the SCORM and H5P packages</a>.</p>\n  <main id="view"')
    .replace("<title>", '<meta name="description" content="Free, quest-based systems engineering lessons, from the first idea to the last day of a product. Draft.">\n  <title>');
  if (!html.includes("sitenote") || !html.includes('name="description"')) { console.error("app/index.html changed: update addSiteNote"); process.exit(2); }
  writeFileSync(page, html);
}

function main() {
  execFileSync("node", [join(root, "tools/validate-content.mjs")], { stdio: "inherit", cwd: root });
  const review = process.argv.includes("--review"), dist = join(root, review ? "dist-review" : "dist");
  if (review && process.argv.includes("--overlay")) { console.error("--review never takes an overlay: the review copy must hold public text only"); process.exit(2); }
  const site = process.argv.includes("--site");
  if (site && (review || process.argv.includes("--overlay"))) { console.error("--site is the public site: never with --review or --overlay"); process.exit(2); }
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist, { recursive: true });
  cpSync(join(root, "engine"), join(dist, "engine"), { recursive: true, filter: s => !s.endsWith(".json") });
  cpSync(join(root, "app"), dist, { recursive: true });
  const bundle = loadBundle(), t = process.argv.indexOf("--track");
  if (t > 0) {
    bundle.lmsTrack = process.argv[t + 1];
    if (!bundle.tracks.some(x => x.id === bundle.lmsTrack)) { console.error(`unknown track "${bundle.lmsTrack}". Tracks: ${bundle.tracks.map(x => x.id).join(", ")}`); process.exit(2); }
  }
  writeFileSync(join(dist, "content.js"), "window.SEQA_CONTENT = " + JSON.stringify(bundle) + ";\n");
  const i = process.argv.indexOf("--overlay");
  if (i > 0) {
    const ov = JSON.parse(readFileSync(process.argv[i + 1], "utf8"));
    writeFileSync(join(dist, "overlay.js"), "window.SEQA_OVERLAY = " + JSON.stringify(ov.tokens ?? {}) + ";\n");
    console.log("overlay.js written: dist/ now holds program-specific text and must not be committed or published");
  } else {
    writeFileSync(join(dist, "overlay.js"), "window.SEQA_OVERLAY = null;\n");
  }
  if (review) addReviewPanel(dist);
  if (site) addSiteNote(dist);
  console.log(`built ${review ? "dist-review" : "dist"}/`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
