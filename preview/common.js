// Shared by the preview's pages: the service worker, the visitor's own files, and small helpers.
import { readZipIndex, readEntry, packageKind } from "./zipread.js";

export const UPLOADS = "seqa-preview-uploads";
const UPLOAD_LIST = "seqa-preview:uploads";

export const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const $ = sel => document.querySelector(sel);

/** Starts the service worker and waits until it controls this page. false if this browser cannot run one (then nothing can play). */
export async function ensureWorker() {
  if (!("serviceWorker" in navigator)) return false;
  await navigator.serviceWorker.register("sw.js", { type: "module", scope: "./" });
  if (navigator.serviceWorker.controller) return true;
  await navigator.serviceWorker.ready;
  if (navigator.serviceWorker.controller) return true;
  const claimed = await new Promise(res => { navigator.serviceWorker.addEventListener("controllerchange", () => res(true), { once: true }); setTimeout(() => res(false), 4000); });
  if (claimed) return true;
  if (!sessionStorage.getItem("seqa-preview:reloaded")) { sessionStorage.setItem("seqa-preview:reloaded", "1"); location.reload(); await new Promise(() => {}); }
  return false;
}

/** The address of a file inside a package: run/pkg/... or run/up/... (see sw.js). */
export const runUrl = (key, path = "") => `run/${key}/${path}`;
export const pkgKey = file => "pkg/" + file.split("/").join("~");
export const forget = key => navigator.serviceWorker?.controller?.postMessage({ type: "forget", key });

export function listUploads() { try { return JSON.parse(localStorage.getItem(UPLOAD_LIST)) ?? []; } catch { return []; } }

/** Reads a file the visitor picked, checks what it is, and keeps it in this browser. Returns { key, kind, title } or throws a plain-language Error. */
export async function addUpload(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let index;
  try { index = readZipIndex(bytes); } catch (e) { throw new Error(`${file.name} is not a ZIP, SCORM or .h5p file (${e.message}).`); }
  let manifest = null;
  if (index.has("imsmanifest.xml")) manifest = new TextDecoder().decode(await readEntry(bytes, index.get("imsmanifest.xml")));
  const kind = packageKind(index, manifest);
  if (!kind?.kind) throw new Error(manifest ? `${file.name} has a manifest, but not for SCORM 1.2 or 2004.` : `${file.name} has neither an imsmanifest.xml (SCORM) nor an h5p.json (H5P) at its top.`);
  let title = kind.title || file.name;
  if (kind.kind === "h5p") { try { title = JSON.parse(new TextDecoder().decode(await readEntry(bytes, index.get("h5p.json")))).title || file.name; } catch { /* keep the file name */ } }
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  await (await caches.open(UPLOADS)).put(new URL("_uploads/" + id, location.href).href, new Response(bytes, { headers: { "content-type": "application/zip" } }));
  const item = { key: "up/" + id, kind: kind.kind === "h5p" ? "h5p" : "scorm", name: file.name, title, added: new Date().toISOString() };
  localStorage.setItem(UPLOAD_LIST, JSON.stringify([item, ...listUploads()]));
  return item;
}

export async function removeUpload(key) {
  await (await caches.open(UPLOADS)).delete(new URL("_uploads/" + key.slice(3), location.href).href);
  localStorage.setItem(UPLOAD_LIST, JSON.stringify(listUploads().filter(u => u.key !== key)));
  for (const k of Object.keys(localStorage)) if (k.endsWith(":" + key)) localStorage.removeItem(k);
  forget(key);
}

/** The page's ?src=... (a package key) and ?title=... */
export function params() {
  const q = new URLSearchParams(location.search), key = q.get("src") ?? "";
  return { key: /^(pkg|up)\/[A-Za-z0-9._~-]+$/.test(key) ? key : null, title: q.get("title") ?? "" };
}
