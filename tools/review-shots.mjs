#!/usr/bin/env node
// Takes the feature screenshots for the review panel from the real app. Run after: node tools/build.mjs --review
// Writes dist-review/review/shots/<feature id>.jpg (never committed). Fails if a step points at something the app no longer has.
import http from "node:http";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const root = new URL("../dist-review", import.meta.url).pathname, types = { html: "text/html", js: "text/javascript", css: "text/css" };
const features = JSON.parse(readFileSync(new URL("../review/features.json", import.meta.url), "utf8"));
const srv = http.createServer((q, r) => { try { const p = q.url === "/" ? "/index.html" : q.url, b = readFileSync(root + p); r.writeHead(200, { "content-type": types[p.split(".").pop()] ?? "image/jpeg" }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`, browser = await chromium.launch(), bad = [];
mkdirSync(root + "/review/shots", { recursive: true });
await Promise.all(features.map(async f => {
  const ctx = await browser.newContext({ viewport: { width: 880, height: 600 }, deviceScaleFactor: 1.5 }), p = await ctx.newPage(); p.setDefaultTimeout(8000);
  try {
    await p.goto(base + f.open); await p.waitForSelector("#view h2"); await p.waitForSelector(".rv-tabs button");
    if (!f.panel) await p.click('.rv button:has-text("Hide")');
    const found = new Set(), look = async () => { for (const s of f.steps) if (s.at && await p.$(s.at)) found.add(s.id); };
    await look();
    for (const [act, sel] of f.shot) act === "click" ? await p.click(sel) : await p.locator(sel).first().evaluate(e => { e.scrollIntoView(); scrollBy(0, -40); });
    await look();
    for (const s of f.steps) if (s.at && !found.has(s.id)) bad.push(`${f.id}/${s.id}: nothing at ${s.at}`);
    await p.addStyleTag({ content: ".rv-open{display:none!important} .rv-status{visibility:hidden}" });
    await p.screenshot({ path: `${root}/review/shots/${f.id}.jpg`, type: "jpeg", quality: 78 });
  } catch (e) { bad.push(`${f.id}: ${e.message.split("\n")[0]}`); }
  await ctx.close();
}));
await browser.close(); srv.close();
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`${features.length} screenshots written`);
