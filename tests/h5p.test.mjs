// The H5P packager (tools/package-h5p.mjs): every course and lesson becomes a .h5p that H5P's own content check would keep as written.
import test from "node:test";
import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { loadBundle } from "../tools/build.mjs";
import { createH5p, H5P_LIBRARIES } from "../tools/package-h5p.mjs";

const bundle = loadBundle();
const h5p = createH5p(bundle);
const byId = new Map([...bundle.lessons, ...bundle.exercises, ...bundle.quests].map(d => [d.id, d]));

/** Reads a ZIP from tools/zip.mjs (deflate, sizes in the local header): { name: Buffer } */
function unzip(buf) {
  const out = {};
  for (let p = 0; buf.readUInt32LE(p) === 0x04034b50;) {
    const size = buf.readUInt32LE(p + 18), nameLen = buf.readUInt16LE(p + 26), extra = buf.readUInt16LE(p + 28);
    const name = buf.toString("utf8", p + 30, p + 30 + nameLen), start = p + 30 + nameLen + extra;
    out[name] = inflateRawSync(buf.subarray(start, start + size));
    p = start + size;
  }
  return out;
}
const open = file => { const f = unzip(file); return { meta: JSON.parse(f["h5p.json"]), content: JSON.parse(f["content/content.json"]).content, names: Object.keys(f) }; };
const lib = item => item.content.library.split(" ")[0];
const choices = c => c.filter(x => lib(x) === "H5P.MultiChoice").map(x => x.content.params);

// What H5P's PHP validator (h5p.classes.php validateText) keeps: div, span, p, br, plus each field's semantics tags (and li with ul or ol).
const KEEP = { text: "div span p br strong em del s a ul ol li h2 h3 hr pre code", question: "div span p br strong em sub sup h2 h3 pre code", answer: "div span p br strong em sub sup code" };
// Its attribute rules: style survives only on these tags, and only declarations that a pattern for the field allows. H5P.AdvancedText's
// semantics turn on font size, color and background, and every text field allows text-align. Colors must be 6-digit hex.
const STYLEABLE = new Set("span p div h1 h2 h3 table col figure td th li".split(" "));
const STYLES = { text: [/^font-size: *[0-9.]+(em|px|%) *;?$/i, /^color: *#[a-f0-9]{6} *;?$/i, /^background-color: *#[a-f0-9]{6} *;?$/i, /^text-align: *(center|left|right);?$/i], question: [], answer: [] };
function tagsOk(html, field, where) {
  const keep = new Set(KEEP[field].split(" "));
  for (const [, t] of html.matchAll(/<\/?([a-zA-Z0-9]+)/g)) assert.ok(keep.has(t), `${where}: <${t}> would be dropped from ${field}`);
  for (const [, t, attrs] of html.matchAll(/<([a-zA-Z0-9]+)((?:\s+[a-z-]+="[^"]*")*)\s*>/g)) for (const [, name, value] of attrs.matchAll(/([a-z-]+)="([^"]*)"/g)) {
    if (name === "class") { assert.match(value, /^(seqa-[a-z-]+ ?)+$/, `${where}: class "${value}" on <${t}>`); continue; }
    assert.equal(name, "style", `${where}: <${t} ${name}> is not an attribute the packager writes`);
    assert.ok(STYLEABLE.has(t), `${where}: a style on <${t}> would be dropped`);
    for (const d of value.split(";").map(x => x.trim()).filter(Boolean)) assert.ok(STYLES[field].some(re => re.test(d)), `${where}: style "${d}" would be dropped from ${field}`);
  }
  assert.doesNotMatch(html.replace(/<[^>]*>/g, ""), /[<>]/, `${where}: a stray angle bracket`);
  assert.doesNotMatch(html, /\*\*|\{\{pdkm:/, `${where}: raw Markdown or a token left in the text`);
}
function checkFile(file, where) {
  const { meta, content, names } = open(file);
  assert.deepEqual(names.sort(), ["content/content.json", "h5p.json"]);
  assert.equal(meta.mainLibrary, "H5P.Column");
  assert.ok(meta.title.length > 0 && meta.title.length <= 255);
  assert.deepEqual(meta.preloadedDependencies.map(d => `${d.machineName} ${d.majorVersion}.${d.minorVersion}`).sort(),
    Object.values(H5P_LIBRARIES).map(([n, a, b]) => `${n} ${a}.${b}`).sort());
  assert.ok(content.length > 0);
  const ids = content.map(x => x.content.subContentId);
  assert.equal(new Set(ids).size, ids.length, `${where}: sub-content ids repeat`);
  for (const x of content) assert.match(x.content.subContentId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
  for (const x of content) {
    if (lib(x) === "H5P.AdvancedText") tagsOk(x.content.params.text, "text", where);
    else {
      assert.equal(lib(x), "H5P.MultiChoice", where);
      const p = x.content.params;
      tagsOk(p.question, "question", where);
      for (const a of p.answers) tagsOk(a.text, "answer", where);
      assert.ok(p.answers.some(a => a.correct), `${where}: a question with no right answer`);
      assert.equal(p.behaviour.type, p.answers.filter(a => a.correct).length > 1 ? "multi" : "single");
    }
  }
  return content;
}

test("every lesson: its text, then one question per knowledge-check question, with the same right answers", () => {
  for (const l of bundle.lessons) {
    const c = checkFile(h5p.lesson(l).file, l.id), qs = l.check?.questions ?? [];
    assert.equal(lib(c[0]), "H5P.AdvancedText");
    const mc = choices(c);
    assert.equal(mc.length, qs.length, l.id);
    qs.forEach((q, i) => assert.deepEqual(mc[i].answers.flatMap((a, k) => a.correct ? [k] : []), q.answer, `${l.id} ${q.id}`));
  }
});

test("every course: all its steps in order, each boss as two questions, the capstone last", () => {
  for (const t of bundle.tracks) {
    const c = checkFile(h5p.track(t).file, t.id), steps = t.tiers.flatMap(x => x.steps).map(id => byId.get(id));
    const expected = steps.reduce((n, d) => n + (d.kind === "lesson" ? d.check?.questions?.length ?? 0 : d.mode === "knockout" ? 2 : 0), 0);
    assert.equal(choices(c).length, expected, t.id);
    const all = JSON.stringify(c);
    for (const d of steps) assert.ok(all.includes(JSON.stringify(d.title.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")).slice(1, -1)), `${t.id}: ${d.id} missing`);
    if (t.capstone) assert.match(c.at(-1).content.params.text, /^<h2 class="seqa-h" style="color:#[0-9a-f]{6}">Capstone: /);
  }
});

test("a boss: the right name and fix against its two decoys, the right one first in the data (the platform shuffles)", () => {
  const t = bundle.tracks.find(x => x.tiers.some(y => y.steps.some(s => byId.get(s)?.mode === "knockout")));
  const ko = t.tiers.flatMap(x => x.steps).map(id => byId.get(id)).find(d => d.mode === "knockout");
  const mc = choices(open(h5p.track(t).file).content), i = mc.findIndex(p => p.answers[0].text.includes(ko.failureMode.name.replace(/"/g, "&quot;")));
  assert.ok(i >= 0);
  assert.equal(mc[i].answers.length, 1 + ko.decoys.length);
  assert.equal(mc[i].answers.filter(a => a.correct).length, 1);
  assert.ok(mc[i + 1].answers[0].correct && mc[i + 1].answers[0].text.includes(ko.failureMode.fix.slice(0, 20).replace(/"/g, "&quot;")));
  assert.equal(mc[i].behaviour.randomAnswers, true);
});

test("content cannot add HTML, and tokens take the overlay or the fallback", () => {
  const l = { id: "x", title: "A <b>title</b>", minutes: 1, body: "<script>alert(1)</script> and {{pdkm:Role.LSE.name|the Lead Systems Engineer}}\n\n| A | B |\n| 1 | <i>2</i> |",
    check: { questions: [{ id: "q1", prompt: "<img src=x>?", choices: ["a", "b"], answer: [1], why: "because" }] } };
  const plain = JSON.stringify(open(createH5p(bundle).lesson(l).file).content);
  assert.doesNotMatch(plain, /<script|<img|<b>|<i>/);
  assert.match(plain, /&lt;script&gt;/);
  assert.match(plain, /the Lead Systems Engineer/);
  const over = JSON.stringify(open(createH5p(bundle, { tokens: { "Role.LSE.name": "Chief Engineer" } }).lesson(l).file).content);
  assert.match(over, /Chief Engineer/);
  assert.doesNotMatch(over, /the Lead Systems Engineer/);
});

test("the same content always gives the same bytes", () => {
  const t = bundle.tracks[0];
  assert.ok(createH5p(bundle).track(t).file.equals(createH5p(bundle).track(t).file));
});

test("the command: the whole academy as a ZIP of .h5p files, and one .h5p per course with --track", () => {
  const dir = mkdtempSync(join(tmpdir(), "seqa-h5p-")), root = join(import.meta.dirname, "..");
  try {
    execFileSync("node", ["tools/package-h5p.mjs", "--out", join(dir, "all.zip")], { cwd: root, stdio: "pipe" });
    const all = unzip(readFileSync(join(dir, "all.zip")));
    assert.ok(all["README.txt"]);
    assert.equal(Object.keys(all).filter(n => /^courses\/.+\.h5p$/.test(n)).length, bundle.tracks.length);
    assert.equal(Object.keys(all).filter(n => /^lessons\/.+\.h5p$/.test(n)).length, bundle.lessons.length);
    const t = bundle.tracks[0];
    execFileSync("node", ["tools/package-h5p.mjs", "--track", t.id, "--out", join(dir, "one.h5p")], { cwd: root, stdio: "pipe" });
    assert.ok(readFileSync(join(dir, "one.h5p")).equals(all[`courses/${t.id}.h5p`]));
    assert.throws(() => execFileSync("node", ["tools/package-h5p.mjs", "--track", "no-such-track", "--out", join(dir, "x.h5p")], { cwd: root, stdio: "pipe" }));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
