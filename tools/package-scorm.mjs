#!/usr/bin/env node
// Builds dist/ and wraps it as a SCORM package (a ZIP with imsmanifest.xml at its root).
//   node tools/package-scorm.mjs [--version 1.2|2004] [--track track-id] [--out packages/name.zip] [--overlay file]
// Use --track to make one package per course. Without it, the LMS shows "completed" only when every track is done.
// Tried in a local Moodle 4.5. Try it in the target Moodle before relying on it.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { deflateRawSync, crc32 } from "node:zlib";
import { fileURLToPath } from "node:url";
import { loadBundle } from "./build.mjs";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const version = arg("--version", "1.2");
if (!["1.2", "2004"].includes(version)) { console.error("--version must be 1.2 or 2004"); process.exit(2); }
const trackId = arg("--track");
const track = trackId && loadBundle().tracks.find(t => t.id === trackId);
if (process.argv.includes("--track") && !track) { console.error("--track must be one of: " + loadBundle().tracks.map(t => t.id).join(", ")); process.exit(2); }
const out = join(root, arg("--out", `packages/se-quest-academy${track ? "-" + track.id : ""}-scorm-${version}.zip`));

const buildArgs = [join(root, "tools/build.mjs")]; if (arg("--overlay")) buildArgs.push("--overlay", arg("--overlay"));
if (track) buildArgs.push("--track", track.id);
execFileSync("node", buildArgs, { stdio: "inherit", cwd: root });
const dist = join(root, "dist");
const files = [];
(function walk(d) { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : files.push(relative(dist, p).split("\\").join("/")); } })(dist);
files.sort();

const xml = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const title = xml("SE Quest Academy" + (track ? ": " + track.title : ""));
const packageId = "se-quest-academy" + (track ? "-" + track.id : "");
const fileTags = files.map(f => `      <file href="${f}"/>`).join("\n");
const manifest12 = `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="${packageId}" version="1.0" xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata><schema>ADL SCORM</schema><schemaversion>1.2</schemaversion></metadata>
  <organizations default="org1">
    <organization identifier="org1"><title>${title}</title>
      <item identifier="item1" identifierref="res1"><title>${title}</title></item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="res1" type="webcontent" adlcp:scormtype="sco" href="index.html">
${fileTags}
    </resource>
  </resources>
</manifest>
`;
const manifest2004 = `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="${packageId}" version="1.0" xmlns="http://www.imsglobal.org/xsd/imscp_v1p1" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_v1p3" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.imsglobal.org/xsd/imscp_v1p1 imscp_v1p1.xsd http://www.adlnet.org/xsd/adlcp_v1p3 adlcp_v1p3.xsd">
  <metadata><schema>ADL SCORM</schema><schemaversion>2004 4th Edition</schemaversion></metadata>
  <organizations default="org1">
    <organization identifier="org1"><title>${title}</title>
      <item identifier="item1" identifierref="res1"><title>${title}</title></item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="res1" type="webcontent" adlcp:scormType="sco" href="index.html">
${fileTags}
    </resource>
  </resources>
</manifest>
`;

// Minimal ZIP writer (deflate), so no zip tool is needed.
function zip(entries) {
  const chunks = [], central = []; let offset = 0;
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name), comp = deflateRawSync(data), crc = crc32(data) >>> 0;
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(8, 8);
    lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nameBuf.length, 26);
    chunks.push(lh, nameBuf, comp);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(8, 10);
    ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0x21, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(offset, 42);
    central.push(ch, nameBuf);
    offset += lh.length + nameBuf.length + comp.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, cd, end]);
}

const entries = [{ name: "imsmanifest.xml", data: Buffer.from(version === "1.2" ? manifest12 : manifest2004) },
  ...files.map(f => ({ name: f, data: readFileSync(join(dist, f)) }))];
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, zip(entries));
console.log(`wrote ${relative(root, out)} (${entries.length} files, SCORM ${version})`);
