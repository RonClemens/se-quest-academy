// The preview's service worker. It serves the files inside a package straight from its ZIP, so a SCORM package or an .h5p runs
// exactly as built, with nothing unpacked on the server: run/pkg/<file>/<path> is a package the site built (packages/<file>, with
// "~" for "/"), run/up/<id>/<path> is a file the visitor opened from their own device (kept in this browser's Cache Storage only).
// run/<key>/.seqa-preview-files.json lists the files in the package.
import { readZipIndex, readEntry, cleanPath } from "./zipread.js";

export const UPLOADS = "seqa-preview-uploads";
const INDEX = ".seqa-preview-files.json";   // not a name a package would use
const TYPES = { html: "text/html", htm: "text/html", js: "text/javascript", mjs: "text/javascript", css: "text/css", json: "application/json", xml: "application/xml",
  xsd: "application/xml", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", ico: "image/x-icon",
  woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf", eot: "application/vnd.ms-fontobject", mp3: "audio/mpeg", mp4: "video/mp4", webm: "video/webm",
  txt: "text/plain", vtt: "text/vtt", pdf: "application/pdf" };
const typeOf = p => TYPES[(p.split(".").pop() ?? "").toLowerCase()] ?? "application/octet-stream";

const scope = new URL(self.registration.scope), runBase = new URL("run/", scope).pathname;
const open = new Map();   // package key -> Promise<{ bytes, index }>

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("message", e => { if (e.data?.type === "forget") open.delete(e.data.key); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin === self.location.origin && u.pathname.startsWith(runBase)) e.respondWith(serve(u));
});

async function load(kind, id) {
  let res;
  if (kind === "pkg") res = await fetch(new URL("packages/" + id.split("~").map(encodeURIComponent).join("/"), scope), { cache: "no-cache" });
  else res = await (await caches.open(UPLOADS)).match(new URL("_uploads/" + id, scope).href);
  if (!res?.ok) throw new Error("missing");
  const bytes = new Uint8Array(await res.arrayBuffer());
  return { bytes, index: readZipIndex(bytes) };
}

const notFound = msg => new Response(msg, { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });

async function serve(u) {
  const m = /^(pkg|up)\/([A-Za-z0-9._~-]+)\/(.*)$/.exec(u.pathname.slice(runBase.length));
  if (!m) return notFound("Not a package address.");
  const key = `${m[1]}/${m[2]}`;
  if (!open.has(key)) { const p = load(m[1], m[2]); open.set(key, p); p.catch(() => open.delete(key)); }
  let pkg;
  try { pkg = await open.get(key); } catch { return notFound("This package is not here any more. Go back to the list and open it again."); }
  // The list of files in the package, so a page can look without asking for files that may not be there.
  if (m[3] === INDEX) return new Response(JSON.stringify([...pkg.index.keys()]), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
  let path;
  try { path = cleanPath(m[3].split("/").map(decodeURIComponent).join("/")); } catch { path = null; }
  if (path === null) return notFound("Not found.");
  const entry = pkg.index.get(path) ?? pkg.index.get(path ? path + "/index.html" : "index.html");
  if (!entry) return notFound(`${path} is not in this package.`);
  const body = await readEntry(pkg.bytes, entry);
  return new Response(body, { headers: { "content-type": typeOf(pkg.index.has(path) ? path : "index.html"), "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}
