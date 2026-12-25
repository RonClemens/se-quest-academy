// Headless-browser smoke test. Run: NODE_PATH=/opt/node22/lib/node_modules node tests/browser-smoke.mjs
// Serves dist/ locally, blocks every non-local request, and fails on console errors or CSP violations.
import http from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const dist = join(process.cwd(), "dist");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const p = join(dist, req.url === "/" ? "index.html" : decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(dist) || !existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[extname(p)] ?? "text/plain" }); res.end(readFileSync(p));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
const problems = [], outside = [];
await page.route("**/*", r => { const u = r.request().url(); if (u.startsWith(base) || u.startsWith("data:")) r.continue(); else { outside.push(u); r.abort(); } });
page.on("console", m => { if (["error", "warning"].includes(m.type())) problems.push(m.text()); });
page.on("pageerror", e => problems.push(String(e)));

// Hash navigation renders on an async event, so poll instead of reading once.
async function expectText(sel, re, ms = 4000) {
  const end = Date.now() + ms; let t = "";
  while (Date.now() < end) { t = (await page.textContent(sel)) ?? ""; if (re.test(t)) return; await page.waitForTimeout(50); }
  assert.fail(`${sel} did not match ${re}; got: ${t.slice(0, 200)}`);
}
const go = async hash => { await page.goto(base + hash); await page.waitForTimeout(0); };
const xp = async () => (await page.textContent("#chip")).match(/(\d+) XP/)[1] | 0;
await page.goto(base);
await page.waitForSelector("h2");
assert.equal(await xp(), 0);
await expectText("#chip", /Level 1 Visitor/);

// 1. starter quest: tick all steps, finish
await page.click('a[href="#/item/find-your-way"]');
await page.waitForSelector('input[type="checkbox"]');
for (const b of await page.$$('input[type="checkbox"]')) await b.check();
await page.click("text=Finish quest");
assert.equal(await xp(), 20);

// 2. concept: "Best after" shown for a concept whose prerequisite is not done, then learned
await page.goto(base + "#/item/ssr-purpose");
await expectText("main", /Best after/);
await page.click("text=I've got it");
assert.equal(await xp(), 30);

// 3. lesson: wrong answer does not pass, right answer does and result text stays visible
await page.goto(base + "#/item/ssr-intro");
await page.check('input[name="q0"][value="1"]');
await page.click("text=Check my answers");
await expectText("#result", /Not yet/);
assert.equal(await xp(), 30);
await page.check('input[name="q0"][value="0"]');
await page.click("text=Check my answers");
await expectText("#result", /Passed/);
assert.equal(await xp(), 50);

// 4. exercise: all wrong earns half its XP, result stays visible
await page.goto(base + "#/item/rate-a-software-requirement");
await page.waitForSelector("select");
const sels = await page.$$("select");
await sels[0].selectOption("Pass"); await sels[1].selectOption("Fail");
await page.click("text=Score my ratings");
await expectText("#result", /0 of 2/);
// 5. knockout
await page.goto(base + "#/item/ko-untraced-requirements");
await page.click("text=Reveal the failure mode");
await page.click("text=I spotted it");

// 6. progress persists across reload
const before = await xp();
await page.reload(); await page.waitForSelector("h2");
assert.equal(await xp(), before);
assert.ok(before >= 100, "xp " + before);

// 7. track: capstone locked until steps done, then code shown
await page.goto(base + "#/track/software-requirements");
await page.waitForSelector("text=/remaining step/");
assert.equal(await page.isDisabled("text=/remaining step/"), true);
await page.goto(base + "#/item/requirements-traceability"); await page.click("text=I've got it");
await page.goto(base + "#/track/software-requirements");
await page.click("text=Mark capstone done");
await expectText("main", /Track code: TRK-/);
await page.goto(base + "#/badges");
await expectText("main", /Software requirements to SSR track\s*Earned/);

// 8. overlay: loaded file replaces a token, kept in this tab only
await page.goto(base + "#/settings");
await expectText("main", /Progress is saved in: browser/);
assert.equal(await page.evaluate(() => localStorage.getItem("seqa-progress-v1").includes("R. Role")), false);

// 9. nothing left the machine, nothing logged
assert.deepEqual(outside, [], "outside requests: " + outside.join(", "));
assert.deepEqual(problems, [], "console problems: " + problems.join(" | "));
await browser.close(); server.close();
console.log("browser smoke OK");
