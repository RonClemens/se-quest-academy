// Vendors the lifecycle series (methodology layer) from the SE Workbench into data-schema/vendored/se-workbench/,
// pinned to a commit, verbatim, with sha256s (Architecture Guidance: vendor a pinned snapshot, never hand-edit it).
// The first three files are also vendored by ipb_viz and read by SETR_Trng, so every app in the
// lifecycle series shows the same roles, documents and maturities.
//   node tools/vendor-lifecycle.mjs [<workbench checkout>]   refresh from the checkout's HEAD (default ../mk--710-ssr-syseng-story)
//   node tools/vendor-lifecycle.mjs --check                  the vendored files match VENDOR.json (and the source commit, if the checkout is there)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), OUT = path.join(ROOT, "data-schema", "vendored", "se-workbench");
const FILES = { "series.json": "methodology/lifecycle-series/series.json", "lifecycle.mjs": "methodology/lifecycle-series/lifecycle.mjs", "cdrl-model.json": "docs/cdrl-path/cdrl-did-data-model.json", "cdrl-purposes.json": "docs/cdrl-path/cdrl-purposes.json" };
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const args = process.argv.slice(2), check = args.includes("--check"), src = path.resolve(ROOT, args.find((a) => !a.startsWith("--")) || "../mk--710-ssr-syseng-story");

if (check) {
  const v = JSON.parse(fs.readFileSync(path.join(OUT, "VENDOR.json"), "utf8")), bad = [];
  for (const [f, h] of Object.entries(v.files)) if (sha(fs.readFileSync(path.join(OUT, f))) !== h) bad.push(`${f}: changed since vendoring`);
  if (fs.existsSync(path.join(src, ".git"))) {
    for (const [f, p] of Object.entries(FILES)) {
      let at = null; try { at = execFileSync("git", ["-C", src, "show", `${v.commit}:${p}`]); } catch { bad.push(`${p}: not at ${v.commit.slice(0, 7)} in ${src} (fetch it)`); continue; }
      if (sha(at) !== v.files[f]) bad.push(`${f}: differs from ${p} at ${v.commit.slice(0, 7)}`);
    }
  }
  if (bad.length) { console.log(bad.join("\n")); process.exit(1); }
  console.log(`data-schema/vendored/se-workbench: ${Object.keys(v.files).length} files match ${v.repo}@${v.commit.slice(0, 7)}`); process.exit(0);
}
const commit = execFileSync("git", ["-C", src, "rev-parse", "HEAD"]).toString().trim();
fs.mkdirSync(OUT, { recursive: true });
const files = {};
for (const [f, p] of Object.entries(FILES)) { const b = execFileSync("git", ["-C", src, "show", `${commit}:${p}`]); fs.writeFileSync(path.join(OUT, f), b); files[f] = sha(b); }
const series = JSON.parse(fs.readFileSync(path.join(OUT, "series.json"), "utf8"));
fs.writeFileSync(path.join(OUT, "VENDOR.json"), JSON.stringify({ repo: "RonClemens/MK--710-SSR-SysEng-Story", commit, format: series.format, version: series.version, paths: FILES, files }, null, 1) + "\n");
console.log(`vendored ${series.format} v${series.version} from ${commit.slice(0, 7)}`);
