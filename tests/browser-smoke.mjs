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

const lesson = JSON.parse(readFileSync("content/lessons/ssr-intro.json", "utf8"));
const rate = JSON.parse(readFileSync("content/exercises/rate-a-software-requirement.json", "utf8"));
const tracks = ["software-requirements", "preliminary-design", "design-to-evidence"].map(id => JSON.parse(readFileSync(`content/tracks/${id}.json`, "utf8")));
const answer = async (l, right) => { for (const [i, q] of l.check.questions.entries()) await page.check(`input[name="q${i}"][value="${right ? q.answer[0] : (q.answer[0] + 1) % q.choices.length}"]`); };

// 3. lesson: wrong answer does not pass, right answer does and result text stays visible
await page.goto(base + "#/item/ssr-intro");
assert.equal(await page.$$eval("main table tbody tr", r => r.length), 4);
assert.ok(await page.$(".callout.good"));
await answer(lesson, false);
await page.click("text=Check my answers");
await expectText("#result", /Not yet/);
assert.equal(await xp(), 30);
await answer(lesson, true);
await page.click("text=Check my answers");
await expectText("#result", /Passed/);
assert.equal(await xp(), 50);

// 4. exercise: all wrong earns no XP but still counts as done, result stays visible
await page.goto(base + "#/item/rate-a-software-requirement");
await page.waitForSelector("select");
const sels = await page.$$("select");
await expectText("main", /A pump that spins too fast can burst/);
const keys = rate.items.flatMap(it => rate.criteria.map(c => [it.expert[c.id], c.options]));
assert.equal(sels.length, keys.length);
for (const [i, s] of sels.entries()) await s.selectOption(keys[i][1].find(o => o !== keys[i][0]));
await page.click("text=Score my ratings");
await expectText("#result", /0 of 24/);
await expectText("#result", /Better: .*pump speed within 1%/);
assert.equal(await page.$$eval("#result .card", c => c.length), rate.items.length);
// 5. knockout
await page.goto(base + "#/item/ko-untraced-requirements");
await page.click("text=Reveal the failure mode");
await page.click("text=I spotted it");

// 6. progress persists across reload
const before = await xp();
await page.reload(); await page.waitForSelector("h2");
assert.equal(await xp(), before);
assert.equal(before, 80); // 20 quest + 10 concept + 20 lesson + 0 all-wrong rating + 30 boss

// 7. track: capstone locked until steps done, then code shown
for (const track of tracks) {
await page.goto(base + "#/track/" + track.id);
await expectText("main h2", new RegExp(track.title));
await page.waitForSelector("text=/remaining step/");
assert.equal(await page.isDisabled("text=/remaining step/"), true);
for (const id of track.tiers.flatMap(t => t.steps)) {
  await page.goto(base + "#/item/" + id);
  const at = await page.waitForSelector("main h2"); assert.ok(at);
  assert.doesNotMatch(await page.textContent("main"), /\[object|undefined/, id);
  if (await page.$("main .tag.done")) continue;
  if (id.startsWith("ko-")) { await page.click("text=Reveal the failure mode"); await page.click("text=I spotted it"); }
  else if (id.startsWith("rate-")) {
    const x = JSON.parse(readFileSync(`content/exercises/${id}.json`, "utf8")), want = x.items.flatMap(it => x.criteria.map(c => it.expert[c.id]));
    for (const [i, s] of (await page.$$("select")).entries()) await s.selectOption(want[i]);
    await page.click("text=Score my ratings"); await expectText("#result", new RegExp(`${want.length} of ${want.length}`));
  }
  else if (/^(ssr|pdr|cdr|trr|svr)-/.test(id)) { await answer(JSON.parse(readFileSync(`content/lessons/${id}.json`, "utf8")), true); await page.click("text=Check my answers"); await expectText("#result", /Passed/); }
  else { for (const b of await page.$$('input[type="checkbox"]')) await b.check(); await page.click("text=Finish quest"); }
}
await page.goto(base + "#/track/" + track.id);
await page.click("text=Mark capstone done");
await expectText("main", /Track code: TRK-/);
}
await page.goto(base + "#/badges");
await expectText("main", /Software requirements to SSR track\s*Earned/);
await expectText("main", /Preliminary design to PDR track\s*Earned/);

// 7a. alternative guides are shown
await page.goto(base + "#/item/ssr-safety-levels");
await expectText("main .guidance", /Your contract decides.*MIL-STD-882E.*DO-178C/s);

// 7b. reference page: every PKM event listed, SSR filled in
await page.goto(base + "#/reference");
await expectText("main", /Done when/);
assert.equal(await page.$$eval("main .card", c => c.length), 12);

// 7b2. a page opened from far down a list starts at its top
await page.goto(base + "#/quests"); await page.waitForSelector('a[href="#/item/pdr-summary"]');
await page.click('a[href="#/item/pdr-summary"]'); await expectText("main h2", /on to the CDR/);
await page.waitForFunction(() => scrollY === 0);

// 7b3. erase: asks once on the button (no confirm box), then clears
{
  const p2 = await ctx.newPage(); await p2.goto(base + "#/settings");
  const chip = async () => p2.textContent("#chip"), had = await chip();
  assert.doesNotMatch(had, / 0 XP|Visitor0 XP/);
  await p2.click("text=Erase my progress"); assert.equal(await chip(), had);
  await p2.click("text=Really erase?"); assert.match(await chip(), /Visitor0 XP/);
  await p2.close();
}

// 7c. phone width: no sideways scrolling of the page
await page.setViewportSize({ width: 375, height: 800 });
for (const h of ["#/item/ssr-documents", "#/item/rate-a-software-requirement", "#/item/pdr-documents", "#/item/pdr-interface-design", "#/quests", "#/reference"]) {
  await page.goto(base + h); await page.waitForSelector("h2");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "page scrolls sideways at " + h);
  assert.ok(await page.evaluate(() => { const n = document.getElementById("nav"), a = n.querySelector("[aria-current]").getBoundingClientRect(); return n.offsetHeight < 70 && a.left >= 0 && a.right <= innerWidth; }), "menu is one row with the open page in view at " + h);
}
await page.setViewportSize({ width: 1280, height: 800 });

// 8. progress is saved in the browser and holds no overlay text (this does not load an overlay)
await page.goto(base + "#/settings");
await expectText("main", /Progress is saved in: browser/);
assert.equal(await page.evaluate(() => localStorage.getItem("seqa-progress-v1").includes("R. Role")), false);

// 9. nothing left the machine, nothing logged
assert.deepEqual(outside, [], "outside requests: " + outside.join(", "));
assert.deepEqual(problems, [], "console problems: " + problems.join(" | "));
await browser.close(); server.close();
console.log("browser smoke OK");
