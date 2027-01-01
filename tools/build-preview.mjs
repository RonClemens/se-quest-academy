#!/usr/bin/env node
// Builds the package preview into dist-preview/: a page that plays the SCORM packages with a stand-in LMS and the .h5p files with an
// H5P player, in any modern browser, phones included. The Pages workflow copies it to the public site as preview/.
//   node tools/build-preview.mjs
// It makes the same packages the packagers make (SCORM 1.2 and 2004, whole academy and one per course; every course and lesson .h5p),
// keeps them as ZIPs (the page's service worker plays them without unpacking), and adds the h5p-standalone player and the H5P
// libraries (tools/fetch-h5p-libraries.mjs, pinned in preview/h5p-libraries.json; needs network the first time). It runs tools/package-scorm.mjs, which rebuilds dist/: build the site after this.
// Never takes an overlay: the preview is public.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadBundle } from "./build.mjs";
import { fetchLibraries, fetchPlayer, LOCK, PLAYER } from "./fetch-h5p-libraries.mjs";
import { readZipIndex, readEntry } from "../preview/zipread.js";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const out = join(root, "dist-preview");
const PAGE_FILES = ["index.html", "index.js", "scorm.html", "scorm.js", "h5p.html", "h5p.js", "common.js", "lms.js", "zipread.js", "sw.js", "style.css", "look.js"];

async function main() {
  if (process.argv.includes("--overlay")) { console.error("the preview is public: it never takes an overlay"); process.exit(2); }
  const player = fetchPlayer({ log: m => console.log("  " + m) }), libs = fetchLibraries({ log: m => console.log("  " + m) });

  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, "packages/scorm"), { recursive: true });
  for (const f of PAGE_FILES) cpSync(join(root, "preview", f), join(out, f));
  // The look (docs/H5P-LOOK.md): the shared template code, and the site's templates, default first.
  cpSync(join(root, "engine/h5p-look.js"), join(out, "h5p-look.js"));
  mkdirSync(join(out, "look"));
  const looks = readdirSync(join(root, "templates/h5p")).filter(f => f.endsWith(".json")).sort((a, b) => (b === "se-quest-academy.json") - (a === "se-quest-academy.json") || a.localeCompare(b))
    .map(f => { cpSync(join(root, "templates/h5p", f), join(out, "look", f)); return { file: `look/${f}`, name: JSON.parse(readFileSync(join(root, "templates/h5p", f), "utf8")).name }; });
  cpSync(join(player, "dist"), join(out, "h5p/player"), { recursive: true, filter: s => !/\.d\.ts$/.test(s) });
  cpSync(join(player, "LICENSE"), join(out, "h5p/player/LICENSE.txt"));
  for (const n of readdirSync(libs)) if (!n.startsWith(".")) cpSync(join(libs, n), join(out, "h5p/libraries", n), { recursive: true, filter: s => !s.endsWith(".commit") });

  const bundle = loadBundle(), scorm = [];
  for (const version of ["1.2", "2004"]) for (const t of [null, ...bundle.tracks]) {
    const file = `scorm/se-quest-academy${t ? "-" + t.id : ""}-scorm-${version}.zip`;
    execFileSync("node", [join(root, "tools/package-scorm.mjs"), "--version", version, ...(t ? ["--track", t.id] : []), "--out", `dist-preview/packages/${file}`], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
    scorm.push({ file, version, track: t?.id ?? null, trackTitle: t?.title ?? null, title: `SE Quest Academy${t ? ": " + t.title : ""} (SCORM ${version})` });
  }
  scorm.sort((a, b) => (a.track === null ? -1 : b.track === null ? 1 : a.trackTitle.localeCompare(b.trackTitle)) || a.version.localeCompare(b.version));

  // The H5P packager's academy ZIP holds one .h5p per course and per lesson: keep each .h5p as it is.
  const tmp = join(out, ".h5p-all.zip");
  execFileSync("node", [join(root, "tools/package-h5p.mjs"), "--out", tmp], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
  const all = new Uint8Array(readFileSync(tmp)), ix = readZipIndex(all), h5p = { courses: [], lessons: [] };
  for (const [name, entry] of ix) {
    const m = /^(courses|lessons)\/([\w.-]+)\.h5p$/.exec(name);
    if (!m) continue;
    const bytes = await readEntry(all, entry), inner = readZipIndex(bytes);
    const meta = JSON.parse(Buffer.from(await readEntry(bytes, inner.get("h5p.json"))).toString());
    const file = `h5p/${name}`;
    mkdirSync(dirname(join(out, "packages", file)), { recursive: true });
    writeFileSync(join(out, "packages", file), bytes);
    h5p[m[1]].push({ file, id: m[2], title: meta.title });
  }
  rmSync(tmp);
  const order = new Map(bundle.lessons.map((l, i) => [l.id, i]));
  h5p.courses.sort((a, b) => a.title.localeCompare(b.title));
  h5p.lessons.sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9));

  let build = "unknown"; try { build = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).trim(); } catch { /* not a clone */ }
  writeFileSync(join(out, "catalog.json"), JSON.stringify({ build, builtAt: new Date().toISOString(), player: { name: PLAYER.name, version: PLAYER.version },
    libraries: LOCK.map(({ machineName, version, repo, commit }) => ({ machineName, version, repo, commit })), looks, scorm, h5p }, null, 1));
  console.log(`built dist-preview/ (${scorm.length} SCORM packages, ${h5p.courses.length} course and ${h5p.lessons.length} lesson .h5p files)`);
}

main().catch(e => { console.error(e.message ?? e); process.exit(1); });
