// Pictures for the game board, drawn as SVG elements. Nothing is loaded and no HTML is parsed.
const NS = document.getElementById("art").namespaceURI;   // from the empty <svg> in index.html, so no address is written here
export function svg(tag, attrs = {}, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  e.append(...kids.flat(Infinity).filter(Boolean));
  return e;
}
const pic = (box, cls, label, ...kids) => svg("svg", { viewBox: box, class: cls, ...(label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" }) }, ...kids);
const line = d => svg("path", { d, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" });
const dot = (cx, cy, r = 1.6) => svg("circle", { cx, cy, r, fill: "currentColor" });

const ICONS = {
  lesson: () => [line("M12 7c-2-2-5-2-8-1v12c3-1 6-1 8 1 2-2 5-2 8-1V6c-3-1-6-1-8 1zM12 7v12")],
  quest: () => [line("M6 21V4h11l-3 4 3 4H6")],
  boss: () => [line("M5 10L4 4l4 3h8l4-3-1 6c1 6-2 10-7 10S4 16 5 10zM9 16h6"), dot(9, 12), dot(15, 12)],
  rate: () => [line("M12 4v16M8 20h8M5 7h14M5 7l-3 6h6zM19 7l-3 6h6z")],
  concept: () => [line("M9 18h6M10 21h4M9 15c0-2-3-3-3-6.5a6 6 0 0 1 12 0C18 12 15 13 15 15z")],
  star: () => [svg("path", { d: "M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z", fill: "currentColor" })],
  flag: () => [line("M6 21V4h12l-3 4 3 4H6")],
  heart: () => [svg("path", { d: "M12 20S3 14 3 8.5C3 5.5 5.2 4 7.3 4 9.3 4 11 5 12 7c1-2 2.7-3 4.7-3C18.8 4 21 5.5 21 8.5 21 14 12 20 12 20z", fill: "currentColor" })],
  cloud: () => [svg("path", { d: "M6 18a4 4 0 0 1 0-8 6 6 0 0 1 11.5-1A4.5 4.5 0 0 1 18 18z", fill: "currentColor" })]
};
export const icon = (name, cls = "ico") => pic("0 0 24 24", cls, null, ICONS[name]());

const PIPS = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[7, 7], [12, 12], [17, 17]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]], 6: [[7, 6.5], [7, 12], [7, 17.5], [17, 6.5], [17, 12], [17, 17.5]] };
export const die = n => pic("0 0 24 24", "die", null, svg("rect", { x: 2, y: 2, width: 20, height: 20, rx: 4, fill: "#fff", stroke: "#1b2430", "stroke-width": 1.5 }), PIPS[n].map(([x, y]) => svg("circle", { cx: x, cy: y, r: 2, fill: "#1b2430" })));

const eyes = (y, l = 15, r = 25) => [svg("circle", { cx: l, cy: y, r: 3, fill: "#fff" }), svg("circle", { cx: r, cy: y, r: 3, fill: "#fff" }), svg("circle", { cx: l, cy: y, r: 1.5, fill: "#1b2430" }), svg("circle", { cx: r, cy: y, r: 1.5, fill: "#1b2430" })];
const base = color => svg("ellipse", { cx: 20, cy: 43, rx: 14, ry: 4, fill: color, stroke: "#1b2430", "stroke-width": 1.5 });
const P = (d, fill) => svg("path", { d, fill, stroke: "#1b2430", "stroke-width": 1.5, "stroke-linejoin": "round" });
/** The six playing pieces. The order is saved with progress: add at the end only. */
export const PIECES = [
  ["Rocket", () => [base("#d1495b"), P("M12 30l-4 8 8-3zM28 30l4 8-8-3z", "#d1495b"), P("M20 3c7 6 9 15 8 32H12C11 18 13 9 20 3z", "#f2f5f9"), svg("circle", { cx: 20, cy: 18, r: 4.5, fill: "#4fa3d1", stroke: "#1b2430", "stroke-width": 1.5 })]],
  ["Robot", () => [base("#3b7dbd"), P("M20 9V4M11 27h18v12H11z", "#9db8d2"), P("M8 9h24v17H8z", "#c9d8e6"), eyes(16), P("M14 22h12", "none")]],
  ["Owl", () => [base("#8a5a2b"), P("M8 8l6 3h12l6-3v18c0 8-5 14-12 14S8 34 8 26z", "#b9834f"), P("M14 30c2 4 10 4 12 0", "none"), eyes(18), P("M18 22h4l-2 4z", "#f3c623")]],
  ["Fox", () => [base("#c2571a"), P("M8 6l7 6h10l7-6v16L20 38 8 22z", "#e8803a"), P("M12 26l8 12 8-12-8 4z", "#fff"), eyes(20), svg("circle", { cx: 20, cy: 34, r: 2, fill: "#1b2430" })]],
  ["Turtle", () => [base("#2c7a4b"), P("M14 22V11c0-9 12-9 12 0v11z", "#9ccf8a"), P("M6 38c0-20 28-20 28 0z", "#3f9a63"), P("M20 23v15M11 30h18", "none"), eyes(12, 17, 23)]],
  ["Star", () => [base("#a87900"), P("M20 4l5 10 11 1.5-8 7.5 2 13-10-6-10 6 2-13-8-7.5L15 14z", "#f3c623"), eyes(20, 16, 24)]]
];
export const piece = (n, label = null) => pic("0 0 40 48", "piece", label, PIECES[n][1]());

/** A boss. The shape and color come from its id, so each boss always looks the same. */
export function monster(id, beaten = false) {
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const fill = ["#c8553d", "#7a5ab0", "#2f7f79", "#b0457b", "#4a6fb5", "#8a7a1f"][h % 6], shape = (h >>> 4) % 3, horns = (h >>> 7) % 3;
  const bodies = ["M20 96c-8-50 10-72 40-72s48 22 40 72l-13-9-13 9-14-9-14 9-13-9z", "M60 22c30 0 44 18 44 42s-14 34-44 34-44-10-44-34 14-42 44-42z", "M24 98V44c0-28 72-28 72 0v54z"];
  const tops = ["M34 32L22 8l24 16zM86 32L98 8 74 24z", "M60 24V6M52 26L42 10M68 26l10-16", "M30 40c-20-4-20-24-12-32 0 12 8 18 22 20zM90 40c20-4 20-24 12-32 0 12-8 18-22 20z"];
  const cross = x => svg("path", { d: `M${x - 7} 47l14 14M${x + 7} 47l-14 14`, stroke: "#1b2430", "stroke-width": 4, "stroke-linecap": "round" });
  const eye = x => [svg("circle", { cx: x, cy: 54, r: 10, fill: "#fff" }), svg("circle", { cx: x + 1, cy: 56, r: 4.5, fill: "#1b2430" })];
  return pic("0 0 120 104", "monster" + (beaten ? " beaten" : ""), null,
    svg("path", { d: tops[horns], fill, stroke: "#1b2430", "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round" }), svg("path", { d: bodies[shape], fill, stroke: "#1b2430", "stroke-width": 3, "stroke-linejoin": "round" }),
    beaten ? [cross(44), cross(76), svg("path", { d: "M46 82q14-12 28 0", fill: "none", stroke: "#1b2430", "stroke-width": 4, "stroke-linecap": "round" })]
      : [eye(44), eye(76), svg("path", { d: "M40 74h40l-6 10-7-8-7 8-7-8-7 8z", fill: "#fff", stroke: "#1b2430", "stroke-width": 2.5, "stroke-linejoin": "round" })]);
}
