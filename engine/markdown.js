// A tiny Markdown subset, parsed to plain data. The UI builds DOM from it with textContent, so content can never inject HTML.
//   ## heading | paragraph | - list | 1. list | | table | (first row is the header) | > good: > bad: > note: > warn: callouts | **bold**
export function parseBlocks(text) {
  const out = [];
  for (const chunk of String(text ?? "").split(/\n{2,}/)) {
    const lines = chunk.split("\n").map(l => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines.length === 1 && lines[0].startsWith("## ")) out.push({ type: "h", text: lines[0].slice(3) });
    else if (lines.every(l => l.startsWith("- "))) out.push({ type: "ul", items: lines.map(l => l.slice(2)) });
    else if (lines.every(l => /^\d+\. /.test(l))) out.push({ type: "ol", items: lines.map(l => l.replace(/^\d+\. /, "")) });
    else if (lines.every(l => l.startsWith("|") && l.endsWith("|"))) {
      const [head, ...rows] = lines.map(l => l.slice(1, -1).split("|").map(c => c.trim()));
      out.push({ type: "table", head, rows });
    } else if (/^> (good|bad|note|warn): /.test(lines[0])) {
      const m = /^> (good|bad|note|warn): (.*)$/.exec(lines.join(" "));
      out.push({ type: "callout", tone: m[1], text: m[2] });
    } else out.push({ type: "p", text: lines.join(" ") });
  }
  return out;
}

/** Splits **bold** spans: [{ text, bold }] */
export function parseInline(text) {
  return String(text).split(/(\*\*[^*]+\*\*)/).filter(Boolean)
    .map(s => /^\*\*[^*]+\*\*$/.test(s) ? { text: s.slice(2, -2), bold: true } : { text: s, bold: false });
}
