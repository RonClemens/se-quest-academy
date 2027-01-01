// Reads a ZIP file (a SCORM package or an .h5p) in the browser, in the service worker and in Node: stored and deflated entries, no ZIP64.
// Deflate goes through DecompressionStream("deflate-raw"), which Chrome, Edge, Firefox, Safari 16.4+ and Node 22 all have.

const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

/** Makes a path inside the package safe to look up: forward slashes, no leading "./" or "/", no "..". null if it tries to leave the package. */
export function cleanPath(p) {
  const parts = [];
  for (const s of String(p).replace(/\\/g, "/").split("/")) {
    if (s === "" || s === ".") continue;
    if (s === "..") return null;
    parts.push(s);
  }
  return parts.join("/");
}

/** bytes: Uint8Array of the whole file. Returns Map(name -> { method, size, compSize, offset }). Throws on anything that is not a plain ZIP. */
export function readZipIndex(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let end = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 22 - 65535); i--) if (u32(b, i) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error("not a ZIP file (no end record)");
  const count = u16(b, end + 10), cdOffset = u32(b, end + 16);
  if (count === 0xffff || cdOffset === 0xffffffff) throw new Error("ZIP64 files are not supported");
  const out = new Map(), dec = new TextDecoder();
  let p = cdOffset;
  for (let n = 0; n < count; n++) {
    if (u32(b, p) !== 0x02014b50) throw new Error("ZIP central directory is damaged");
    const flags = u16(b, p + 8), method = u16(b, p + 10), compSize = u32(b, p + 20), size = u32(b, p + 24);
    const nameLen = u16(b, p + 28), extraLen = u16(b, p + 30), commentLen = u16(b, p + 32), offset = u32(b, p + 42);
    const raw = dec.decode(b.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
    if (raw.endsWith("/")) continue;
    if (flags & 1) throw new Error(`${raw} is encrypted`);
    if (method !== 0 && method !== 8) throw new Error(`${raw} uses compression method ${method}`);
    const name = cleanPath(raw);
    if (name) out.set(name, { method, size, compSize, offset });
  }
  return out;
}

async function inflateRaw(data) {
  const s = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/** The bytes of one entry (from readZipIndex). */
export async function readEntry(bytes, entry) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (u32(b, entry.offset) !== 0x04034b50) throw new Error("ZIP entry header is damaged");
  const start = entry.offset + 30 + u16(b, entry.offset + 26) + u16(b, entry.offset + 28);
  const data = b.subarray(start, start + entry.compSize);
  const out = entry.method === 0 ? data.slice() : await inflateRaw(data);
  if (out.length !== entry.size) throw new Error("ZIP entry has the wrong length");
  return out;
}

/** What kind of package the file is: "scorm-1.2", "scorm-2004", "h5p" or null, with the SCORM launch page. manifestText: imsmanifest.xml, if any. */
export function packageKind(index, manifestText = null) {
  if (index.has("h5p.json")) return { kind: "h5p", bundlesLibraries: [...index.keys()].some(n => /^[^/]+-\d+\.\d+\/library\.json$/.test(n)) };
  if (!index.has("imsmanifest.xml") || manifestText == null) return null;
  return scormManifest(manifestText);
}

/** Reads what a stand-in LMS needs from imsmanifest.xml, with regular expressions so it also runs where there is no DOMParser (Node, the service worker). */
export function scormManifest(xml) {
  const text = String(xml).replace(/<!--[\s\S]*?-->/g, "");
  const schemaversion = (/<(?:\w+:)?schemaversion>\s*([^<]*?)\s*</i.exec(text) ?? [])[1] ?? "";
  const version = /^1\.2$/.test(schemaversion) ? "1.2" : /2004|CAM 1\.3|^1\.3$/i.test(schemaversion) ? "2004" : null;
  const attr = (tag, name) => (new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, "i").exec(tag) ?? [])[1];
  const orgs = /<(?:\w+:)?organizations\b[^>]*>/i.exec(text), defOrg = orgs && attr(orgs[0], "default");
  const orgRe = /<(?:\w+:)?organization\b[^>]*>[\s\S]*?<\/(?:\w+:)?organization>/gi;
  let org = null;
  for (const m of text.matchAll(orgRe)) { const id = attr(m[0].split(">")[0], "identifier"); if (!org || id === defOrg) org = m[0]; if (id === defOrg) break; }
  const title = org ? ((/<(?:\w+:)?title>\s*([^<]*?)\s*</i.exec(org) ?? [])[1] ?? "") : "";
  let ref = null;
  if (org) for (const m of org.matchAll(/<(?:\w+:)?item\b[^>]*>/gi)) { ref = attr(m[0], "identifierref"); if (ref) break; }
  let href = null;
  for (const m of text.matchAll(/<(?:\w+:)?resource\b[^>]*>/gi)) {
    if (ref ? attr(m[0], "identifier") === ref : /scormtype\s*=\s*"sco"/i.test(m[0])) { href = attr(m[0], "href"); break; }
  }
  const unxml = s => s?.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  return { kind: version ? "scorm-" + version : null, version, schemaversion, title: unxml(title), launch: href ? unxml(href) : null };
}
