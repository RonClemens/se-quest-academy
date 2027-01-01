#!/usr/bin/env node
// Gets the H5P player and libraries the preview page plays .h5p files with, as pinned in preview/h5p-libraries.json:
//   .cache/h5p-standalone/         the h5p-standalone player, from npm's tarball (npm pack: no install scripts run), checked against its integrity hash
//   .cache/h5p-libraries/<Machine>-<major>.<minor>/   each library, cloned from the H5P project's GitHub at the pinned commit
// Both folders are git-ignored; nothing is committed.
//   node tools/fetch-h5p-libraries.mjs        fetch what is missing, then check everything
// Each library is checked: its library.json must give the pinned name and version, and every library it preloads must be in the lock.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, cpSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const PINS = JSON.parse(readFileSync(join(root, "preview/h5p-libraries.json"), "utf8"));
export const LOCK = PINS.libraries, PLAYER = PINS.player;
export const CACHE = join(root, ".cache/h5p-libraries"), PLAYER_DIR = join(root, ".cache/h5p-standalone");
export const folderName = l => `${l.machineName}-${l.version.split(".").slice(0, 2).join(".")}`;

/** Checks one fetched library folder against its lock entry. Returns a list of problems (empty: fine). */
export function checkLibrary(entry, dir, lock = LOCK) {
  const p = join(dir, "library.json");
  if (!existsSync(p)) return [`${entry.machineName}: no library.json`];
  const lib = JSON.parse(readFileSync(p, "utf8")), out = [];
  const v = `${lib.majorVersion}.${lib.minorVersion}.${lib.patchVersion}`;
  if (lib.machineName !== entry.machineName) out.push(`${entry.machineName}: library.json names ${lib.machineName}`);
  if (v !== entry.version) out.push(`${entry.machineName}: library.json gives ${v}, the lock pins ${entry.version}`);
  for (const d of lib.preloadedDependencies ?? []) {
    if (!lock.some(x => x.machineName === d.machineName && x.version.startsWith(`${d.majorVersion}.${d.minorVersion}.`)))
      out.push(`${entry.machineName} needs ${d.machineName} ${d.majorVersion}.${d.minorVersion}, which the lock does not hold`);
  }
  for (const f of [...(lib.preloadedJs ?? []), ...(lib.preloadedCss ?? [])]) if (!existsSync(join(dir, f.path))) out.push(`${entry.machineName}: ${f.path} is missing`);
  return out;
}

function fetchOne(entry) {
  const dest = join(CACHE, folderName(entry)), stamp = join(dest, ".commit");
  if (existsSync(stamp) && readFileSync(stamp, "utf8").trim() === entry.commit) return false;
  const tmp = join(CACHE, ".tmp-" + folderName(entry));
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  const git = (...a) => execFileSync("git", ["-C", tmp, ...a], { stdio: ["ignore", "ignore", "inherit"] });
  git("init", "-q"); git("fetch", "-q", "--depth", "1", `https://github.com/${entry.repo}`, entry.commit); git("checkout", "-q", "FETCH_HEAD");
  rmSync(dest, { recursive: true, force: true }); mkdirSync(dest, { recursive: true });
  for (const n of readdirSync(tmp)) if (!n.startsWith(".") && n !== "node_modules") cpSync(join(tmp, n), join(dest, n), { recursive: true });
  writeFileSync(stamp, entry.commit + "\n");
  rmSync(tmp, { recursive: true, force: true });
  return true;
}

/** The player: npm pack downloads the tarball without running any of its scripts; the hash must match the pin before it is unpacked. */
export function fetchPlayer({ log = console.log } = {}) {
  const stamp = join(PLAYER_DIR, ".integrity");
  if (existsSync(stamp) && readFileSync(stamp, "utf8").trim() === PLAYER.integrity && existsSync(join(PLAYER_DIR, "dist/main.bundle.js"))) return PLAYER_DIR;
  const tmp = join(root, ".cache/.tmp-player");
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  const [info] = JSON.parse(execFileSync("npm", ["pack", `${PLAYER.name}@${PLAYER.version}`, "--pack-destination", tmp, "--json", "--ignore-scripts"], { cwd: tmp, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }));
  const tgz = join(tmp, info.filename);
  const got = "sha512-" + createHash("sha512").update(readFileSync(tgz)).digest("base64");
  if (got !== PLAYER.integrity) throw new Error(`${PLAYER.name} ${PLAYER.version}: the download's hash ${got} is not the pinned ${PLAYER.integrity}`);
  mkdirSync(join(tmp, "x"));
  execFileSync("tar", ["-xzf", tgz, "-C", join(tmp, "x")]);
  rmSync(PLAYER_DIR, { recursive: true, force: true });
  cpSync(join(tmp, "x/package"), PLAYER_DIR, { recursive: true });
  writeFileSync(stamp, PLAYER.integrity + "\n");
  rmSync(tmp, { recursive: true, force: true });
  log(`fetched ${PLAYER.name} ${PLAYER.version} (npm, hash checked)`);
  return PLAYER_DIR;
}

export function fetchLibraries({ log = console.log } = {}) {
  mkdirSync(CACHE, { recursive: true });
  const problems = [];
  for (const e of LOCK) {
    if (fetchOne(e)) log(`fetched ${e.machineName} ${e.version} (${e.repo} ${e.commit.slice(0, 7)})`);
    problems.push(...checkLibrary(e, join(CACHE, folderName(e))));
  }
  if (problems.length) throw new Error("H5P libraries:\n" + problems.join("\n"));
  return CACHE;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { fetchPlayer(); fetchLibraries(); console.log(`H5P player and libraries OK (${LOCK.length} libraries) in .cache/`); }
  catch (e) { console.error(e.message); process.exit(1); }
}
