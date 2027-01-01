// The package preview (preview/): its ZIP reader, manifest reader and stand-in LMS, and the app's own SCORM code running against that LMS.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { zip } from "../tools/zip.mjs";
import { readZipIndex, readEntry, cleanPath, scormManifest, packageKind } from "../preview/zipread.js";
import { launch, parseDuration, formatDuration } from "../preview/lms.js";
import { createScormStorage } from "../engine/scorm.js";
import { loadBundle } from "../tools/build.mjs";
import { createH5p } from "../tools/package-h5p.mjs";
import { LOCK, checkLibrary, folderName } from "../tools/fetch-h5p-libraries.mjs";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const memory = () => { let v = null; return { load: () => v && JSON.parse(v), save: x => { v = JSON.stringify(x); }, raw: () => v }; };

test("reads back what tools/zip.mjs writes, and a stored (uncompressed) entry", async () => {
  const big = Buffer.from("SE Quest ".repeat(5000));
  const z = zip([{ name: "a/b.txt", data: big }, { name: "c.json", data: Buffer.from("{}") }]);
  const ix = readZipIndex(new Uint8Array(z));
  assert.deepEqual([...ix.keys()], ["a/b.txt", "c.json"]);
  assert.equal(Buffer.from(await readEntry(z, ix.get("a/b.txt"))).toString(), big.toString());
  // A hand-made stored entry: local header, data, central directory, end record.
  const name = Buffer.from("s.txt"), data = Buffer.from("plain"), lh = Buffer.alloc(30), ch = Buffer.alloc(46), end = Buffer.alloc(22);
  lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26);
  ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(name.length, 28);
  const cd = Buffer.concat([ch, name]);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(30 + name.length + data.length, 16);
  const stored = Buffer.concat([lh, name, data, cd, end]);
  assert.equal(Buffer.from(await readEntry(stored, readZipIndex(stored).get("s.txt"))).toString(), "plain");
  assert.throws(() => readZipIndex(Buffer.from("not a zip at all, not at all, not at all")), /not a ZIP/);
});

test("paths that try to leave the package are dropped", () => {
  assert.equal(cleanPath("./a//b\\c.js"), "a/b/c.js");
  assert.equal(cleanPath("../x"), null);
  assert.equal(cleanPath("a/../../x"), null);
});

test("reads the SCORM version, title and launch page from both manifests the packager writes", () => {
  const m12 = scormManifest(`<?xml version="1.0"?><manifest><metadata><schema>ADL SCORM</schema><schemaversion>1.2</schemaversion></metadata>
    <organizations default="org1"><organization identifier="org0"><title>Other</title><item identifier="i0" identifierref="r0"/></organization>
    <organization identifier="org1"><title>SE Quest Academy: A &amp; B</title><item identifier="i1" identifierref="res1"><title>x</title></item></organization></organizations>
    <resources><resource identifier="r0" href="other.html"/><resource identifier="res1" type="webcontent" adlcp:scormtype="sco" href="index.html"/></resources></manifest>`);
  assert.deepEqual(m12, { kind: "scorm-1.2", version: "1.2", schemaversion: "1.2", title: "SE Quest Academy: A & B", launch: "index.html" });
  assert.equal(scormManifest("<manifest><metadata><schemaversion>2004 4th Edition</schemaversion></metadata></manifest>").version, "2004");
  assert.equal(scormManifest("<manifest><metadata><schemaversion>CAM 1.3</schemaversion></metadata></manifest>").version, "2004");
  assert.equal(scormManifest("<manifest></manifest>").version, null);
});

test("tells an .h5p that carries its own libraries from a content-only one", () => {
  assert.deepEqual(packageKind(new Map([["h5p.json", {}], ["content/content.json", {}]])), { kind: "h5p", bundlesLibraries: false });
  assert.deepEqual(packageKind(new Map([["h5p.json", {}], ["H5P.Column-1.22/library.json", {}]])), { kind: "h5p", bundlesLibraries: true });
  assert.equal(packageKind(new Map([["readme.txt", {}]])), null);
});

test("durations in both SCORM formats", () => {
  assert.equal(parseDuration("0001:02:03.5"), 3723.5);
  assert.equal(parseDuration("PT1H2M3.5S"), 3723.5);
  assert.equal(parseDuration("P1D"), 86400);
  assert.ok(Number.isNaN(parseDuration("PT")));
  assert.ok(Number.isNaN(parseDuration("1:2:3")));
  assert.equal(formatDuration(3723.5, "1.2"), "0001:02:03.50");
  assert.equal(formatDuration(3723.5, "2004"), "PT1H2M3.5S");
});

test("SCORM 1.2: call order, access, vocabulary, and data kept from one session to the next", () => {
  const store = memory();
  let s = launch({ version: "1.2", store }), a = s.api;
  assert.equal(a.LMSGetValue("cmi.core.lesson_status"), ""); assert.equal(a.LMSGetLastError(), "301");
  assert.equal(a.LMSInitialize(""), "true");
  assert.equal(a.LMSInitialize(""), "false"); assert.equal(a.LMSGetLastError(), "101");
  assert.equal(a.LMSGetValue("cmi.core.entry"), "ab-initio");
  assert.equal(a.LMSGetValue("cmi.core.lesson_status"), "not attempted");
  assert.equal(a.LMSGetValue("cmi.core.student_name"), "Learner, Preview");
  assert.equal(a.LMSSetValue("cmi.core.student_name", "x"), "false"); assert.equal(a.LMSGetLastError(), "403");
  assert.equal(a.LMSGetValue("cmi.core.exit"), ""); assert.equal(a.LMSGetLastError(), "404");
  assert.equal(a.LMSSetValue("cmi.core.lesson_status", "done"), "false"); assert.equal(a.LMSGetLastError(), "405");
  assert.equal(a.LMSGetErrorString("405"), "Incorrect Data Type");
  assert.equal(a.LMSSetValue("cmi.core.score.raw", "101"), "false");
  assert.equal(a.LMSSetValue("cmi.bogus", "1"), "false"); assert.equal(a.LMSGetLastError(), "401");
  assert.equal(a.LMSSetValue("cmi.core.lesson_status", "incomplete"), "true");
  assert.equal(a.LMSSetValue("cmi.core.score.raw", "40"), "true");
  assert.equal(a.LMSSetValue("cmi.suspend_data", "x".repeat(5000)), "true");
  assert.match(s.snapshot().warnings.join(" "), /5000 characters, over the 4096/);
  assert.equal(a.LMSSetValue("cmi.suspend_data", "saved"), "true");
  assert.equal(a.LMSSetValue("cmi.interactions.0.id", "q1"), "true");
  assert.equal(a.LMSGetValue("cmi.interactions._count"), "1");
  assert.equal(a.LMSSetValue("cmi.core.session_time", "00:10:00"), "true");
  assert.equal(a.LMSSetValue("cmi.core.exit", "suspend"), "true");
  assert.equal(a.LMSFinish(""), "true");
  assert.equal(a.LMSSetValue("cmi.suspend_data", "late"), "false"); assert.equal(a.LMSGetLastError(), "301");
  assert.equal(s.snapshot().state, "finished");

  s = launch({ version: "1.2", store }); a = s.api; a.LMSInitialize("");
  assert.equal(a.LMSGetValue("cmi.core.entry"), "resume");
  assert.equal(a.LMSGetValue("cmi.suspend_data"), "saved");
  assert.equal(a.LMSGetValue("cmi.core.total_time"), "0000:10:00");
  a.LMSSetValue("cmi.core.exit", ""); a.LMSFinish("");
  // 1.2 keeps the data even after a normal exit; the entry is then "".
  s = launch({ version: "1.2", store }); a = s.api; a.LMSInitialize("");
  assert.equal(a.LMSGetValue("cmi.core.entry"), "");
  assert.equal(a.LMSGetValue("cmi.core.lesson_status"), "incomplete");
  assert.equal(s.snapshot().attempt, 1);
});

test("SCORM 2004: call-order errors, ranges, resume after suspend, new attempt after any other exit", () => {
  const store = memory();
  let s = launch({ version: "2004", store }), a = s.api;
  assert.equal(a.GetValue("cmi.location"), ""); assert.equal(a.GetLastError(), "122");
  assert.equal(a.Commit(""), "false"); assert.equal(a.GetLastError(), "142");
  assert.equal(a.Terminate(""), "false"); assert.equal(a.GetLastError(), "112");
  assert.equal(a.Initialize(""), "true");
  assert.equal(a.Initialize(""), "false"); assert.equal(a.GetLastError(), "103");
  assert.equal(a.GetValue("cmi.completion_status"), "unknown");
  assert.equal(a.GetValue("cmi.location"), ""); assert.equal(a.GetLastError(), "403");
  assert.equal(a.SetValue("cmi.progress_measure", "1.5"), "false"); assert.equal(a.GetLastError(), "407");
  assert.equal(a.SetValue("cmi.progress_measure", "half"), "false"); assert.equal(a.GetLastError(), "406");
  assert.equal(a.SetValue("cmi.learner_id", "x"), "false"); assert.equal(a.GetLastError(), "404");
  assert.equal(a.GetValue("cmi.session_time"), ""); assert.equal(a.GetLastError(), "405");
  assert.equal(a.SetValue("cmi.session_time", "00:10:00"), "false"); assert.equal(a.GetLastError(), "406");
  assert.equal(a.SetValue("cmi.completion_status", "incomplete"), "true");
  assert.equal(a.SetValue("cmi.suspend_data", "state-1"), "true");
  assert.equal(a.SetValue("cmi.exit", "suspend"), "true");
  assert.equal(a.SetValue("adl.nav.request", "continue"), "true");
  assert.equal(a.SetValue("cmi.session_time", "PT5M"), "true");
  assert.equal(a.Terminate(""), "true");
  assert.equal(a.Terminate(""), "false"); assert.equal(a.GetLastError(), "113");
  assert.equal(a.GetValue("cmi.location"), ""); assert.equal(a.GetLastError(), "123");

  s = launch({ version: "2004", store }); a = s.api; a.Initialize("");
  assert.equal(a.GetValue("cmi.entry"), "resume");
  assert.equal(a.GetValue("cmi.suspend_data"), "state-1");
  assert.equal(a.GetValue("cmi.total_time"), "PT0H5M0S");
  a.SetValue("cmi.exit", "normal"); a.Terminate("");
  s = launch({ version: "2004", store }); a = s.api; a.Initialize("");
  assert.equal(a.GetValue("cmi.entry"), "ab-initio");
  assert.equal(a.GetValue("cmi.suspend_data"), ""); assert.equal(a.GetLastError(), "403");
  assert.equal(s.snapshot().attempt, 2);
});

test("a package that closes without finishing keeps only what it committed", () => {
  const store = memory();
  const s = launch({ version: "2004", store }), a = s.api;
  a.Initialize(""); a.SetValue("cmi.exit", "suspend"); a.SetValue("cmi.suspend_data", "kept"); a.Commit(""); a.SetValue("cmi.suspend_data", "lost");
  s.leave();
  assert.equal(s.snapshot().state, "left");
  assert.match(s.snapshot().warnings.join(" "), /without calling Terminate.*lost/s);
  const b = launch({ version: "2004", store }).api; b.Initialize("");
  assert.equal(b.GetValue("cmi.suspend_data"), "kept");
});

for (const version of ["1.2", "2004"]) {
  test(`the app's own SCORM code (engine/scorm.js) saves, reports and resumes through the stand-in LMS, SCORM ${version}`, () => {
    const store = memory(), key = version === "1.2" ? "API" : "API_1484_11";
    let s = launch({ version, store });
    const st = createScormStorage({ [key]: s.api });
    assert.equal(st.version, version);
    assert.equal(st.load(), null);
    assert.equal(st.save('{"xp":30}'), true);
    assert.equal(st.report({ completed: false, progress: 0.25, scorePct: 80 }), true);
    st.close();
    const snap = s.snapshot();
    assert.equal(snap.state, "finished");
    // The only error: SCORM 2004 answers 403 (not initialized) to the first read of an empty suspend_data, as the spec says.
    const errors = snap.log.filter(l => l.error !== 0);
    assert.deepEqual(errors.map(l => [l.args[0], l.error]), version === "2004" ? [["cmi.suspend_data", 403]] : []);
    assert.equal(snap.fields[version === "1.2" ? "Status (cmi.core.lesson_status)" : "Completion (cmi.completion_status)"], "incomplete");
    assert.equal(snap.fields[version === "1.2" ? "Exit (cmi.core.exit)" : "Exit (cmi.exit)"], "suspend");
    s = launch({ version, store });
    assert.equal(createScormStorage({ [key]: s.api }).load(), '{"xp":30}');
  });
}

test("every H5P library the .h5p files name, and everything those preload, is pinned in preview/h5p-libraries.json", () => {
  const bundle = loadBundle(), file = createH5p(bundle).lesson(bundle.lessons[0]).file;
  return (async () => {
    const ix = readZipIndex(file);
    const meta = JSON.parse(Buffer.from(await readEntry(file, ix.get("h5p.json"))).toString());
    for (const d of meta.preloadedDependencies) assert.ok(LOCK.some(l => l.machineName === d.machineName && l.version.startsWith(`${d.majorVersion}.${d.minorVersion}.`)), `${d.machineName} ${d.majorVersion}.${d.minorVersion} not pinned`);
    for (const l of LOCK) { assert.match(l.commit, /^[0-9a-f]{40}$/); assert.match(l.repo, /^h5p\/[\w-]+$/); assert.match(folderName(l), /^[\w.]+-\d+\.\d+$/); }
    assert.deepEqual(checkLibrary(LOCK[0], join(root, "does-not-exist")), [`${LOCK[0].machineName}: no library.json`]);
  })();
});
