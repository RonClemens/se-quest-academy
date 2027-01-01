// The look of the H5P files: a template (templates/h5p/*.json) says the colors, font, corners and the brand words.
// Used by the H5P packager (tools/package-h5p.mjs) and the package preview (preview/), so it has no Node or DOM imports.
//
// A content-only .h5p cannot carry a style sheet: the platform draws it with its own H5P libraries. What the file can carry is what
// H5P's own content check keeps in H5P.AdvancedText: text colors and highlight colors (color, background-color as 6-digit hex),
// font-size and text-align, and class attributes. So the packages carry the brand words, colored headings and callout labels, and
// class hooks (seqa-*). The rest (buttons, answer boxes, the font, corners, spacing, the banner bar) is the "platform CSS" that
// lookCss() writes: in Moodle, an admin pastes it into Site administration > H5P > H5P settings > Custom CSS.

export const LOOK_FORMAT = "seqa-h5p-look/1";

/** The colors a template names, and what each one paints. */
export const COLORS = {
  accent: "buttons, headings, the banner bar and links",
  accentInk: "text on the accent color (button labels, the banner)",
  ink: "body text",
  muted: "second-level text (the tagline, the footer, hints)",
  background: "behind the content",
  surface: "cards, answer boxes and panels",
  line: "borders and rules",
  good: "right answers and Good callouts",
  bad: "wrong answers and Not good callouts",
  warn: "Watch out callouts",
  focus: "the keyboard focus ring (drawn with an ink-colored inner ring, so it shows on any background)"
};
const KEYS = ["format", "name", "colors", "font", "radius", "titlePrefix", "banner", "footer", "labels", "css"];
const LABELS = ["good", "bad", "note", "warn"];
const HEX = /^#[0-9a-f]{6}$/i;   // H5P's content check keeps only 6-digit hex colors in text (3-digit ones are dropped).
const FONT = /^[A-Za-z0-9 ,'"-]{1,200}$/;
const RADIUS = /^(0|[0-9]{1,2}(\.[0-9]{1,3})?(rem|em|px))$/;
const CSS_BANNED = [[/@import/i, "@import"], [/url\s*\(/i, "url(...)"], [/<\//, "</"], [/expression\s*\(/i, "expression(...)"], [/javascript:/i, "javascript:"], [/behavior\s*:/i, "behavior:"]];

const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const clean = o => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith("_")));   // "_comment" keys are notes for people

/**
 * Reads a template over a base (the default template). A template lists only what it changes.
 * Returns { look, errors, warnings }: look is the merged template when there are no errors, else null.
 * Errors are things the packager or the preview refuses; warnings are contrast checks (WCAG 2.1 AA) it reports and keeps.
 */
export function readLook(template, base = null) {
  const errors = [], warnings = [];
  if (!isObj(template)) return { look: null, errors: ["A template is a JSON object, such as { \"name\": \"...\", \"colors\": { ... } }."], warnings };
  const t = clean(template);
  for (const k of Object.keys(t)) if (!KEYS.includes(k)) errors.push(`"${k}" is not a template field. The fields are: ${KEYS.join(", ")}.`);
  if (t.format !== undefined && t.format !== LOOK_FORMAT) errors.push(`"format" must be "${LOOK_FORMAT}".`);
  for (const [k, v] of [["colors", t.colors], ["banner", t.banner], ["labels", t.labels]]) if (v !== undefined && !isObj(v)) errors.push(`"${k}" must be an object.`);
  const b = base ? clean(base) : {};
  const look = {
    format: LOOK_FORMAT,
    name: t.name ?? b.name,
    colors: { ...(b.colors ?? {}), ...(isObj(t.colors) ? clean(t.colors) : {}) },
    font: t.font ?? b.font,
    radius: t.radius ?? b.radius ?? "0",
    titlePrefix: t.titlePrefix ?? b.titlePrefix ?? "",
    banner: { ...(b.banner ?? {}), ...(isObj(t.banner) ? clean(t.banner) : {}) },
    footer: t.footer ?? b.footer ?? "",
    labels: { ...(b.labels ?? {}), ...(isObj(t.labels) ? clean(t.labels) : {}) },
    css: t.css ?? b.css ?? ""
  };
  const text = (v, where, max = 200, empty = true) => {
    if (typeof v !== "string") errors.push(`${where} must be text.`);
    else if (v.length > max) errors.push(`${where} is longer than ${max} characters.`);
    else if (!empty && !v.trim()) errors.push(`${where} must not be empty.`);
  };
  text(look.name, '"name"', 80, false);
  for (const k of Object.keys(look.colors)) if (!(k in COLORS)) errors.push(`"colors.${k}" is not a color a template sets. They are: ${Object.keys(COLORS).join(", ")}.`);
  for (const k of Object.keys(COLORS)) {
    const v = look.colors[k];
    if (v === undefined) errors.push(`"colors.${k}" is missing (${COLORS[k]}).`);
    else if (typeof v !== "string" || !HEX.test(v)) errors.push(`"colors.${k}" must be a 6-digit hex color such as #0c3b6e (H5P drops other forms from the text).`);
    else look.colors[k] = v.toLowerCase();
  }
  if (typeof look.font !== "string" || !FONT.test(look.font)) errors.push('"font" must be a CSS font list of names, commas and quotes, such as system-ui, "Segoe UI", sans-serif.');
  if (typeof look.radius !== "string" || !RADIUS.test(look.radius)) errors.push('"radius" must be a length such as 0.4rem, 6px or 0.');
  text(look.titlePrefix, '"titlePrefix"', 80);
  for (const k of Object.keys(look.banner)) if (!["show", "title", "tagline"].includes(k)) errors.push(`"banner.${k}" is not a banner field. They are: show, title, tagline.`);
  if (typeof (look.banner.show ?? true) !== "boolean") errors.push('"banner.show" must be true or false.');
  look.banner.show = look.banner.show ?? true;
  text(look.banner.title ?? "", '"banner.title"', 80);
  text(look.banner.tagline ?? "", '"banner.tagline"', 160);
  look.banner.title ??= look.name; look.banner.tagline ??= "";
  text(look.footer, '"footer"', 300);
  for (const k of Object.keys(look.labels)) if (!LABELS.includes(k)) errors.push(`"labels.${k}" is not a callout label. They are: ${LABELS.join(", ")}.`);
  for (const k of LABELS) { look.labels[k] ??= { good: "Good", bad: "Not good", note: "Note", warn: "Watch out" }[k]; text(look.labels[k], `"labels.${k}"`, 40, false); }
  if (Array.isArray(look.css)) look.css = look.css.join("\n");
  if (typeof look.css !== "string") errors.push('"css" must be text, or a list of lines.');
  else {
    if (look.css.length > 20000) errors.push('"css" is longer than 20,000 characters.');
    for (const [re, what] of CSS_BANNED) if (re.test(look.css)) errors.push(`"css" must not use ${what}: the look loads nothing from anywhere else.`);
  }
  if (errors.length) return { look: null, errors, warnings };

  const c = look.colors, need = (fg, bg, min, what) => { const r = contrast(c[fg], c[bg]); if (r < min) warnings.push(`${what}: ${fg} on ${bg} has contrast ${r.toFixed(2)}:1, under the ${min}:1 that WCAG 2.1 AA asks for.`); };
  need("accentInk", "accent", 4.5, "Button labels and the banner");
  need("ink", "surface", 4.5, "Body text"); need("ink", "background", 4.5, "Body text on the background");
  need("muted", "surface", 4.5, "Second-level text"); need("accent", "surface", 4.5, "Headings and links");
  for (const k of ["good", "bad", "warn"]) need(k, "surface", 4.5, `The ${k} color as text`);
  need("focus", "ink", 3, "The two colors of the focus ring");
  return { look, errors, warnings };
}

// Colors
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const hex = a => "#" + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
/** a moved toward b by t (0 to 1). */
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** The WCAG contrast ratio of two hex colors, 1 to 21. */
export function contrast(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * The HTML pieces the packager puts in H5P.AdvancedText, branded. Only what H5P's content check keeps: tags from the field's list,
 * class attributes, and style with color or background-color on span, p, h2 and h3. Inline colors make the file look right on any
 * platform; the class hooks let the platform CSS do the rest, and win over the inline colors where the two differ.
 */
export function lookHtml(look) {
  const c = look.colors;
  const banner = () => look.banner.show ? `<p class="seqa-brand"><strong><span style="color:${c.accent}">${esc(look.banner.title)}</span></strong>${look.banner.tagline ? `<br><span class="seqa-tagline" style="color:${c.muted}">${esc(look.banner.tagline)}</span>` : ""}</p>` : "";
  return {
    banner,
    /** A heading; inner is HTML already escaped. */
    heading: (level, inner) => `<${level} class="seqa-h" style="color:${c.accent}">${inner}</${level}>`,
    /** A callout paragraph; text is HTML already escaped. */
    callout: (tone, text) => `<p class="seqa-callout seqa-${tone}"><strong class="seqa-label"><span style="color:${tone === "note" ? c.accent : c[tone]}">${esc(look.labels[tone])}:</span></strong> ${text}</p>`,
    footer: () => look.footer ? `<p class="seqa-footer"><span style="color:${c.muted}">${esc(look.footer)}</span></p>` : "",
    title: t => `${look.titlePrefix}${t}`
  };
}

/**
 * The platform CSS for a look: H5P's own theme variables (the ones its player and libraries read) set from the template's colors,
 * and the seqa-* hooks in the packages. Paste it into Moodle's H5P Custom CSS setting, or give it to any H5P player.
 */
export function lookCss(look) {
  const c = look.colors, white = "#ffffff", black = "#000000";
  const v = {
    "--h5p-theme-main-cta-base": c.accent, "--h5p-theme-main-cta-light": mix(c.accent, white, 0.12), "--h5p-theme-main-cta-dark": mix(c.accent, black, 0.18),
    "--h5p-theme-contrast-cta": c.accentInk, "--h5p-theme-contrast-cta-white": c.accent,
    "--h5p-theme-secondary-cta-base": mix(c.accent, white, 0.88), "--h5p-theme-secondary-cta-light": mix(c.accent, white, 0.94), "--h5p-theme-secondary-cta-dark": mix(c.accent, white, 0.8),
    "--h5p-theme-secondary-contrast-cta": c.ink, "--h5p-theme-secondary-contrast-cta-hover": mix(c.accent, white, 0.92),
    "--h5p-theme-alternative-base": mix(c.accent, white, 0.94), "--h5p-theme-alternative-light": mix(c.accent, white, 0.97),
    "--h5p-theme-alternative-dark": mix(c.accent, white, 0.85), "--h5p-theme-alternative-darker": mix(c.accent, white, 0.78),
    "--h5p-theme-background": c.background, "--h5p-theme-ui-base": c.surface, "--h5p-theme-focus": c.focus,
    "--h5p-theme-text-primary": c.ink, "--h5p-theme-text-secondary": c.muted, "--h5p-theme-text-third": c.muted,
    "--h5p-theme-stroke-1": c.line, "--h5p-theme-stroke-2": mix(c.line, white, 0.5), "--h5p-theme-stroke-3": c.line,
    "--h5p-theme-feedback-correct-main": c.good, "--h5p-theme-feedback-correct-secondary": mix(c.good, white, 0.93), "--h5p-theme-feedback-correct-third": mix(c.good, white, 0.78),
    "--h5p-theme-feedback-incorrect-main": c.bad, "--h5p-theme-feedback-incorrect-secondary": mix(c.bad, white, 0.93), "--h5p-theme-feedback-incorrect-third": mix(c.bad, white, 0.78),
    "--h5p-theme-border-radius-large": `calc(${look.radius} * 1.25)`, "--h5p-theme-border-radius-medium": look.radius, "--h5p-theme-border-radius-small": `calc(${look.radius} * 0.6)`,
    "--h5p-theme-font-name": look.font,
    "--seqa-accent": c.accent, "--seqa-accent-ink": c.accentInk, "--seqa-ink": c.ink, "--seqa-muted": c.muted, "--seqa-line": c.line, "--seqa-surface": c.surface,
    "--seqa-good": c.good, "--seqa-bad": c.bad, "--seqa-warn": c.warn, "--seqa-focus": c.focus, "--seqa-radius": look.radius, "--seqa-font": look.font
  };
  const tint = (k, t = 0.92) => mix(c[k], c.surface, t);
  return `/* ${look.name.replace(/\*\//g, "")}: the look of SE Quest Academy's H5P files, from the template "${look.name.replace(/\*\//g, "")}" (${LOOK_FORMAT}).
   Moodle 4.3.3 and later: Site administration > H5P > H5P settings > Custom CSS. Paste all of it.
   Other H5P players: load it after the H5P styles. It loads nothing from anywhere else. */
:root, .h5p-content {
${Object.entries(v).map(([k, x]) => `  ${k}: ${x};`).join("\n")}
}
.h5p-content { background-color: var(--seqa-surface); color: var(--seqa-ink); font-family: var(--seqa-font); }
.h5p-content .h5p-advanced-text, .h5p-content .h5p-question-introduction, .h5p-content .h5p-answer { font-family: var(--seqa-font); }
.h5p-content .seqa-brand { margin: 0 0 0.75em; padding: 0.6em 0.9em; border-radius: var(--seqa-radius); background-color: var(--seqa-accent) !important; color: var(--seqa-accent-ink) !important; line-height: 1.35; }
.h5p-content .seqa-brand span { color: inherit !important; }
.h5p-content .seqa-brand strong { font-size: 1.1em; letter-spacing: 0.01em; }
.h5p-content .seqa-brand .seqa-tagline { font-size: 0.9em; opacity: 0.9; }
.h5p-content .seqa-h { color: var(--seqa-accent) !important; }
.h5p-content .seqa-callout { margin: 0.6em 0; padding: 0.5em 0.75em; border-left: 4px solid var(--seqa-line); border-radius: 0 var(--seqa-radius) var(--seqa-radius) 0; background-color: var(--seqa-surface); }
.h5p-content .seqa-callout.seqa-good { border-left-color: var(--seqa-good); background-color: ${tint("good")}; }
.h5p-content .seqa-callout.seqa-bad { border-left-color: var(--seqa-bad); background-color: ${tint("bad")}; }
.h5p-content .seqa-callout.seqa-note { border-left-color: var(--seqa-accent); background-color: ${tint("accent")}; }
.h5p-content .seqa-callout.seqa-warn { border-left-color: var(--seqa-warn); background-color: ${tint("warn", 0.9)}; }
.h5p-content .seqa-callout.seqa-good .seqa-label span { color: var(--seqa-good) !important; }
.h5p-content .seqa-callout.seqa-bad .seqa-label span { color: var(--seqa-bad) !important; }
.h5p-content .seqa-callout.seqa-note .seqa-label span { color: var(--seqa-accent) !important; }
.h5p-content .seqa-callout.seqa-warn .seqa-label span { color: var(--seqa-warn) !important; }
.h5p-content .seqa-footer { margin-top: 1em; padding-top: 0.5em; border-top: 1px solid var(--seqa-line); font-size: 0.9em; }
.h5p-content .seqa-footer span { color: var(--seqa-muted) !important; }
.h5p-content a { color: var(--seqa-accent); }
.h5p-content :focus-visible { outline: 3px solid var(--seqa-focus); outline-offset: 2px; box-shadow: 0 0 0 2px var(--seqa-ink); }
${look.css ? `/* The template's own CSS */\n${look.css}\n` : ""}`;
}
