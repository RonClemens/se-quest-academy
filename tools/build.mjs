#!/usr/bin/env node
// Bundles content + engine + app into dist/ as plain static files (no server-side code, no outside hosts).
//   node tools/build.mjs [--overlay path/to/overlay.json] [--track track-id]
// --track makes a build for one course: the LMS hears "completed" when that track is done. All content stays in.
// dist/ works from a static server, from a SCORM/HTML5 package, and (content.js is a classic script) from file://.
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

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
  const seq = l => pkm.events.find(e => e.abbr === l.group)?.sequence ?? 999;   // courses in review order
  return {
    concepts: of("concept"), lessons: of("lesson").sort((a, b) => seq(a) - seq(b) || (a.order ?? 999) - (b.order ?? 999)), quests: of("quest"), exercises: of("exercise"), tracks: of("track"),
    setrReference: of("setr-event"),
    pkmSetrEvents: pkm.events,
    workbenchTabs: read("data-schema/workbench-tabs.json").tabs,
    config: read("engine/config.json"),
    slots: read("content/_slots.json"),
    versions: read("data-schema/PKM_VERSIONS.json")
  };
}

function main() {
  execFileSync("node", [join(root, "tools/validate-content.mjs")], { stdio: "inherit", cwd: root });
  const dist = join(root, "dist");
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
  console.log("built dist/");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
