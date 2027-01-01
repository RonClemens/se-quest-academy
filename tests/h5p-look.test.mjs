// The look of the H5P files (engine/h5p-look.js, templates/h5p/): templates are checked and merged, the packages carry the look in
// the parts H5P keeps, and the platform CSS sets H5P's own theme variables from the template.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { inflateRawSync } from "node:zlib";
import { readLook, lookCss, lookHtml, contrast, mix, COLORS, LOOK_FORMAT } from "../engine/h5p-look.js";
import { loadBundle } from "../tools/build.mjs";
import { createH5p, loadLook } from "../tools/package-h5p.mjs";

const root = join(import.meta.dirname, "..");
const read = f => JSON.parse(readFileSync(join(root, f), "utf8"));
const base = read("templates/h5p/se-quest-academy.json");
const appCss = readFileSync(join(root, "app/style.css"), "utf8");
const bundle = loadBundle();
function unzip(buf) {
  const out = {};
  for (let p = 0; buf.readUInt32LE(p) === 0x04034b50;) {
    const size = buf.readUInt32LE(p + 18), nameLen = buf.readUInt16LE(p + 26), extra = buf.readUInt16LE(p + 28);
    const name = buf.toString("utf8", p + 30, p + 30 + nameLen), start = p + 30 + nameLen + extra;
    out[name] = inflateRawSync(buf.subarray(start, start + size)); p = start + size;
  }
  return out;
}
const texts = file => JSON.parse(unzip(file)["content/content.json"]).content.filter(x => x.content.library.startsWith("H5P.AdvancedText")).map(x => x.content.params.text).join("");

test("the default template is the app's own look, and passes every check", () => {
  const { look, errors, warnings } = readLook(base);
  assert.deepEqual(errors, []); assert.deepEqual(warnings, []);
  const app = Object.fromEntries([...appCss.match(/:root \{([^}]*)\}/)[1].matchAll(/--([a-z-]+):\s*#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map(m => [m[1], "#" + (m[2].length === 3 ? [...m[2]].map(x => x + x).join("") : m[2]).toLowerCase()]));
  for (const [k, a] of [["accent", "accent"], ["accentInk", "accent-ink"], ["ink", "ink"], ["muted", "muted"], ["background", "bg"], ["surface", "card"], ["line", "line"], ["good", "good"], ["bad", "bad"], ["warn", "warn"]])
    assert.equal(look.colors[k], app[a], `${k} should be the app's --${a}`);
  assert.match(appCss, new RegExp(`outline:3px solid ${look.colors.focus}`));
  assert.equal(look.name, "SE Quest Academy");
  assert.equal(look.format, LOOK_FORMAT);
});

test("every template in templates/h5p is accepted over the default", () => {
  for (const f of readdirSync(join(root, "templates/h5p")).filter(f => f.endsWith(".json"))) {
    const r = readLook(read(`templates/h5p/${f}`), base);
    assert.deepEqual(r.errors, [], f); assert.deepEqual(r.warnings, [], f);
  }
});

test("a template lists only what it changes", () => {
  const { look } = readLook({ name: "Mine", colors: { accent: "#224466" } }, base);
  assert.equal(look.colors.accent, "#224466");
  assert.equal(look.colors.good, base.colors.good);
  assert.equal(look.font, base.font);
  assert.equal(look.banner.tagline, base.banner.tagline);
  assert.equal(readLook({ name: "Mine", banner: { title: undefined } }, { ...base, banner: { show: true } }).look.banner.title, "Mine");
});

test("a template that H5P or the look would not keep is refused, with what to fix", () => {
  const bad = (t, re) => { const r = readLook(t, base); assert.equal(r.look, null); assert.ok(r.errors.some(e => re.test(e)), `${JSON.stringify(t)}: ${r.errors.join(" | ")}`); };
  bad({ colors: { accent: "#fff" } }, /6-digit hex/);
  bad({ colors: { accent: "navy" } }, /6-digit hex/);
  bad({ colors: { accnet: "#123456" } }, /accnet/);
  bad({ colour: {} }, /"colour" is not a template field/);
  bad({ font: "Arial; } body { display:none" }, /font/);
  bad({ radius: "calc(1px)" }, /radius/);
  bad({ name: "" }, /name/);
  bad({ css: "@import 'x.css';" }, /@import/);
  bad({ css: ".a { background: url(x.png) }" }, /url/);
  bad({ css: "</style><script>" }, /<\//);
  bad({ format: "other/2" }, /format/);
  bad({ banner: { show: "yes" } }, /banner.show/);
  bad([], /JSON object/);
  assert.ok(readLook({ _comment: "notes are fine", colors: { _note: "so is this" } }, base).look);
});

test("contrast under WCAG AA is a warning, not a refusal", () => {
  assert.ok(Math.abs(contrast("#000000", "#ffffff") - 21) < 1e-9);
  assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
  const r = readLook({ colors: { accent: "#7fb2e5" } }, base);
  assert.ok(r.look);
  assert.ok(r.warnings.some(w => /Button labels/.test(w)) && r.warnings.some(w => /Headings/.test(w)));
});

test("the platform CSS sets H5P's own theme variables from the template, and loads nothing", () => {
  const { look } = readLook({ colors: { accent: "#224466", good: "#115522" }, font: "Verdana, sans-serif", css: [".h5p-content .x { color: red; }"] }, base);
  const css = lookCss(look);
  assert.match(css, /--h5p-theme-main-cta-base: #224466;/);
  assert.match(css, /--h5p-theme-contrast-cta: #ffffff;/);
  assert.match(css, /--h5p-theme-feedback-correct-main: #115522;/);
  assert.match(css, /--h5p-theme-font-name: Verdana, sans-serif;/);
  assert.match(css, /\.seqa-brand/); assert.match(css, /\.seqa-callout\.seqa-good/);
  assert.match(css, /H5P settings > Custom CSS/);
  assert.ok(css.trimEnd().endsWith(".h5p-content .x { color: red; }"));
  assert.doesNotMatch(css, /url\(|@import|https?:/);
  assert.equal((css.match(/\{/g) ?? []).length, (css.match(/\}/g) ?? []).length);
  for (const k of Object.keys(COLORS)) assert.match(css, new RegExp(look.colors[k]));
});

test("the packages carry the look: banner, colored headings and labels, class hooks, the title prefix and the footer", () => {
  const { look } = loadLook(join(root, "templates/h5p/example-harbor-green.json"));
  const h5p = createH5p(bundle, { look }), plain = createH5p(bundle);
  const t = bundle.tracks[0], l = bundle.lessons.find(x => /:::/.test(x.body) || x.body.includes("> ")) ?? bundle.lessons[0];
  const course = h5p.track(t), meta = JSON.parse(unzip(course.file)["h5p.json"]);
  assert.equal(meta.title, `Harbor Green: ${t.title.replace(/\*\*/g, "").replace(/[<>]/g, "")}`.slice(0, 255));
  const html = texts(course.file);
  assert.match(html, /^<p class="seqa-brand"><strong><span style="color:#0b5d4f">Harbor Green Training<\/span><\/strong><br><span class="seqa-tagline" style="color:#566274">An example look/);
  assert.match(html, /<h2 class="seqa-h" style="color:#0b5d4f">/);
  assert.match(html, /<p class="seqa-footer"><span style="color:#566274">Harbor Green is a made-up name/);
  assert.doesNotMatch(html, /#0c3b6e/, "the default accent is gone");
  assert.match(texts(plain.track(t).file), /^<p class="seqa-brand"><strong><span style="color:#0c3b6e">SE Quest Academy</);
  assert.doesNotMatch(texts(plain.track(t).file), /seqa-footer/, "the default has no footer");
  assert.match(texts(h5p.lesson(l).file), /^<p class="seqa-brand">/);
  const L = lookHtml(look);
  assert.equal(L.callout("warn", "x"), '<p class="seqa-callout seqa-warn"><strong class="seqa-label"><span style="color:#8a5a00">Watch out:</span></strong> x</p>');
  assert.equal(lookHtml({ ...look, banner: { ...look.banner, show: false } }).banner(), "");
  assert.equal(L.heading("h3", "a &amp; b"), '<h3 class="seqa-h" style="color:#0b5d4f">a &amp; b</h3>');
  assert.match(lookHtml({ ...look, banner: { show: true, title: "<b>x</b>", tagline: "" } }).banner(), /&lt;b&gt;x&lt;\/b&gt;/);
});

test("the command: --template and --css, the look/ folder in the ZIP, and a refused template stops the build", () => {
  const dir = mkdtempSync(join(tmpdir(), "seqa-look-"));
  try {
    const tpl = join(root, "templates/h5p/example-harbor-green.json");
    execFileSync("node", ["tools/package-h5p.mjs", "--template", tpl, "--out", join(dir, "all.zip"), "--css", join(dir, "look.css")], { cwd: root, stdio: "pipe" });
    const all = unzip(readFileSync(join(dir, "all.zip")));
    assert.equal(all["look/h5p-custom.css"].toString(), readFileSync(join(dir, "look.css"), "utf8"));
    assert.match(all["look/h5p-custom.css"].toString(), /--h5p-theme-main-cta-base: #0b5d4f;/);
    assert.deepEqual(JSON.parse(all["look/template.json"]), read("templates/h5p/example-harbor-green.json"));
    assert.match(all["README.txt"].toString(), /Harbor Green \(example\)/);
    assert.match(all["README.txt"].toString(), /Custom CSS/);
    execFileSync("node", ["tools/package-h5p.mjs", "--out", join(dir, "default.zip")], { cwd: root, stdio: "pipe" });
    assert.match(unzip(readFileSync(join(dir, "default.zip")))["look/h5p-custom.css"].toString(), /--h5p-theme-main-cta-base: #0c3b6e;/);
    const badTpl = join(dir, "bad.json");
    execFileSync("node", ["-e", `require("fs").writeFileSync(${JSON.stringify(badTpl)}, JSON.stringify({ colors: { accent: "red" } }))`]);
    assert.throws(() => execFileSync("node", ["tools/package-h5p.mjs", "--template", badTpl, "--out", join(dir, "x.zip")], { cwd: root, stdio: "pipe" }), e => /6-digit hex/.test(String(e.stderr)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
