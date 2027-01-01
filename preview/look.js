// The look the preview's H5P pages use: the default template, one of the site's example templates, or a template the visitor loads.
// The H5P files keep the look they were built with (banner words, colors in the text); this adds the platform CSS, as a Moodle admin
// adds it once in Site administration > H5P > H5P settings > Custom CSS. See docs/H5P-LOOK.md.
import { readLook, lookCss } from "./h5p-look.js";

const KEY = "seqa-preview:look";
const DEFAULT = "look/se-quest-academy.json";

async function fetchJson(path) { const r = await fetch(path, { cache: "no-cache" }); if (!r.ok) throw new Error(`${path} did not load`); return r.json(); }

/** The look in use: { look, css, warnings, source: "default" | "site" | "yours", file? }. Falls back to the default if a saved one no longer reads. */
export async function activeLook() {
  const base = await fetchJson(DEFAULT);
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch { /* ignore a broken entry */ }
  if (saved?.template) {
    const r = readLook(saved.template, base);
    if (r.look) return { ...r, css: lookCss(r.look), source: saved.source, file: saved.file };
  }
  const r = readLook(base);
  return { ...r, css: lookCss(r.look), source: "default", file: DEFAULT };
}

/** Checks a template and keeps it in this browser. Returns readLook's answer; keeps nothing when it has errors. */
export async function useTemplate(template, source, file) {
  const r = readLook(template, await fetchJson(DEFAULT));
  if (r.look) localStorage.setItem(KEY, JSON.stringify({ template, source, file }));
  return r;
}
export async function useSiteTemplate(file) { return useTemplate(await fetchJson(file), file === DEFAULT ? "default" : "site", file); }
export function useDefault() { localStorage.removeItem(KEY); }

/** Puts the look's CSS on the page, after the H5P styles, and returns the style element. */
export function applyLook(css) {
  let el = document.getElementById("seqa-look");
  if (!el) { el = document.createElement("style"); el.id = "seqa-look"; }
  el.textContent = css;
  (document.head || document.documentElement).append(el);   // last, so it comes after the H5P styles, as Moodle's Custom CSS does
  return el;
}
