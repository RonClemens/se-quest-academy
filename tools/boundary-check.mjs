#!/usr/bin/env node
// Public/private boundary check. Never prints text it matched: only file names, counts and rule ids.
//   node tools/boundary-check.mjs            checks the working tree
//   node tools/boundary-check.mjs --staged   checks what is staged (used by the git hook)
// Rules:
//  B1 no tracked path under overlay/ or private/, and no *.overlay.json outside mock-data/
//  B2 no data/office/archive/binary files (pdf, docx, pptx, xlsx, zip, step, glb ...) unless listed in data-boundary-allow.json
//  B3 every content document is classification "public" (overlay-only only under mock-data/)
//  B4 verbatim government text (meta.sources[].quote) needs meta.reviewed by a person
//  B5 no outside hosts in shipped files (app/, engine/, preview/): no http(s):// or protocol-relative URLs
//  B6 app/index.html carries a Content-Security-Policy with no outside host and no unsafe-inline/eval for scripts
//  B8 no program names in public content (weapon designations and the like)
//  B7 public content must not contain {{pdkm:...}} tokens without a fallback
//  B9 every preview/*.html page carries a Content-Security-Policy with no outside host and no unsafe-inline/eval for scripts
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, extname, relative } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const problems = [];
const fail = (rule, file, msg) => problems.push(`${rule} ${file}: ${msg}`);

function trackedFiles() {
  const args = process.argv.includes("--staged") ? ["diff", "--cached", "--name-only", "--diff-filter=ACMR"] : ["ls-files", "--cached", "--others", "--exclude-standard"];
  try { return execFileSync("git", args, { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean); }
  catch { return walk(root).map(f => relative(root, f)); }
}
function walk(dir) {
  const out = [];
  for (const n of readdirSync(dir)) {
    if ([".git", "node_modules", "dist"].includes(n)) continue;
    const p = join(dir, n);
    statSync(p).isDirectory() ? out.push(...walk(p)) : out.push(p);
  }
  return out;
}

const BINARY = new Set([".pdf", ".docx", ".doc", ".pptx", ".ppt", ".xlsx", ".xls", ".csv", ".zip", ".7z", ".tar", ".gz", ".step", ".stp", ".glb", ".gltf", ".sldprt", ".sldasm", ".png", ".jpg", ".jpeg", ".gif", ".webm", ".mp4", ".h5p"]);
const allowPath = join(root, "data-boundary-allow.json");
const allow = new Set(existsSync(allowPath) ? JSON.parse(readFileSync(allowPath, "utf8")).files ?? [] : []);

const files = trackedFiles();
for (const f of files) {
  if (/^(overlay|private)\//.test(f)) fail("B1", f, "path is private-only");
  if (/\.overlay\.json$/.test(f) && !f.startsWith("mock-data/")) fail("B1", f, "overlay file outside mock-data/");
  if (BINARY.has(extname(f).toLowerCase()) && !allow.has(f)) fail("B2", f, "data/binary file not in data-boundary-allow.json");
}

const PROGRAM_TERMS = /\bMK[\s_-]*\d{2,3}\b|\bADCAP\b|\btorpedo/i;
const walkJson = f => { try { return JSON.parse(readFileSync(join(root, f), "utf8")); } catch { return null; } };
const strings = (v, out = []) => { if (typeof v === "string") out.push(v); else if (v && typeof v === "object") for (const x of Object.values(v)) strings(x, out); return out; };

for (const f of files.filter(f => /^(content|reference|mock-data)\/.*\.json$/.test(f) && !/\/_/.test(f))) {
  const d = walkJson(f);
  if (!d) { fail("B3", f, "not valid JSON"); continue; }
  const cls = d.meta?.classification;
  if (cls !== "public" && !(cls === "overlay-only" && f.startsWith("mock-data/"))) fail("B3", f, `classification "${cls}" not allowed here`);
  for (const s of d.meta?.sources ?? []) if (s.quote && !(d.meta.reviewed?.by && d.meta.reviewed?.date)) fail("B4", f, "verbatim source without a person's review");
  if (f.startsWith("content/") || f.startsWith("reference/")) {
    const n = strings(d).reduce((c, s) => c + [...s.matchAll(/\{\{pdkm:[^}|]*\}\}/g)].length, 0);
    if (n) fail("B7", f, `${n} token(s) without a fallback`);
    const named = strings(d).filter(s => PROGRAM_TERMS.test(s)).length;
    if (named) fail("B8", f, `${named} string(s) name a specific program`);
  }
}

const URL_RE = /(?:https?:)?\/\/[A-Za-z0-9]/g;
for (const f of files.filter(f => /^(app|engine|preview)\/.*\.(js|html|css)$/.test(f))) {
  const t = readFileSync(join(root, f), "utf8").replace(/\/\/ [^\n]*|\/\*[\s\S]*?\*\//g, ""); // ignore comments
  const hits = [...t.matchAll(URL_RE)].length;
  if (hits) fail("B5", f, `${hits} outside URL(s)`);
}

const html = join(root, "app/index.html");
if (existsSync(html)) {
  const t = readFileSync(html, "utf8");
  const m = /http-equiv="Content-Security-Policy"\s+content="([^"]*)"/.exec(t);
  if (!m) fail("B6", "app/index.html", "no Content-Security-Policy");
  else {
    const csp = m[1];
    if (/https?:|\/\/|\*/.test(csp.replace(/'self'/g, ""))) fail("B6", "app/index.html", "CSP names an outside host or wildcard");
    if (/script-src[^;]*('unsafe-inline'|'unsafe-eval')/.test(csp)) fail("B6", "app/index.html", "CSP allows unsafe script");
    if (!/connect-src 'none'/.test(csp)) fail("B6", "app/index.html", "CSP must set connect-src 'none'");
  }
}

// The preview page fetches its own list and package files (connect-src 'self'), but like the app it loads nothing from another host.
for (const f of files.filter(f => /^preview\/[^/]+\.html$/.test(f))) {
  const m = /http-equiv="Content-Security-Policy"\s+content="([^"]*)"/.exec(readFileSync(join(root, f), "utf8"));
  if (!m) { fail("B9", f, "no Content-Security-Policy"); continue; }
  if (/https?:|\/\/|\*/.test(m[1].replace(/'self'/g, ""))) fail("B9", f, "CSP names an outside host or wildcard");
  if (/script-src[^;]*('unsafe-inline'|'unsafe-eval')/.test(m[1])) fail("B9", f, "CSP allows unsafe script");
  if (!/default-src 'none'/.test(m[1])) fail("B9", f, "CSP must start from default-src 'none'");
}

if (problems.length) { console.error(problems.join("\n")); console.error(`${problems.length} boundary problem(s)`); process.exit(1); }
console.log(`boundary OK (${files.length} files checked)`);
