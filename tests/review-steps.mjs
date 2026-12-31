// Plays every test step in the review panel: it is locked until it was tried, says what comes first, and follows the page.
// Run after: node tools/build.mjs --review     NODE_PATH=/opt/node22/lib/node_modules node tests/review-steps.mjs [screenshot folder]
import http from "node:http";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const root = new URL("../dist-review", import.meta.url).pathname, types = { html: "text/html", js: "text/javascript", css: "text/css", jpg: "image/jpeg" }, shots = process.argv[2];
const srv = http.createServer((q, r) => { const p = q.url === "/" ? "/index.html" : q.url; try { const b = readFileSync(root + p); r.writeHead(200, { "content-type": types[p.split(".").pop()] ?? "text/plain" }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`, features = JSON.parse(readFileSync(new URL("../review/features.json", import.meta.url), "utf8")), browser = await chromium.launch(), problems = [];
const read = (kind, id) => JSON.parse(readFileSync(new URL(`../content/${kind}/${id}.json`, import.meta.url), "utf8"));

// One learner per feature. `s(id)` is what the panel says about a step.
async function start(id, hash = "#/today", size = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport: size, reducedMotion: "reduce", hasTouch: size.width < 640, isMobile: size.width < 640 }), p = await ctx.newPage(); p.setDefaultTimeout(7000);
  p.on("pageerror", e => problems.push(`${id}: ${e}`));
  await p.goto(base + hash); await p.waitForSelector("#view h2"); if (size.width < 640) return { p };
  await p.click('.rv-side button:has-text("Test")');
  const f = features.find(x => x.id === id), li = sid => p.locator(`.rv-steps > li:nth-child(${f.steps.findIndex(x => x.id === sid) + 1})`);
  const until = async (what, test) => { for (let i = 0; i < 60; i++) { if (await test()) return; await p.waitForTimeout(50); } assert.fail(`${id}: ${what}. Panel: ${(await p.textContent(".rv-body")).slice(0, 700)}`); };
  return { p,
    on: (title = f.title) => until(`panel shows ${title}`, async () => (await p.textContent(".rv-body h3")).trim().startsWith(title)),
    now: sid => until(`step ${sid} is the current one`, async () => /now/.test(await li(sid).getAttribute("class") ?? "")),
    first: (sid, re) => until(`${sid} says ${re} comes first`, async () => await li(sid).locator(".rv-first").count() && re.test(await li(sid).locator(".rv-first").textContent()) && !await li(sid).locator(".ok").count()),
    locked: sid => until(`${sid} is locked`, async () => await li(sid).locator(".ok").count() && await li(sid).locator(".ok").isDisabled()),
    open: sid => until(`${sid} can be answered`, async () => await li(sid).locator(".ok").count() && await li(sid).locator(".ok").isEnabled()),
    works: async sid => { await li(sid).locator(".ok").click(); await until(`${sid} saved`, async () => await li(sid).locator('.ok[aria-pressed="true"]').count()); },
    take: sid => li(sid).locator('button:has-text("Take me there")').click(), pick: t => p.click(`.rv button:has-text("${t}")`),
    go: async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(60); }, outlined: sel => p.waitForSelector(`${sel}.rv-show`), until };
}
const beat = async (p, id, wrongFirst = false) => { const x = read("exercises", id); for (const t of [x.failureMode.name, x.failureMode.fix]) await p.click(`#view .choice:text-is(${JSON.stringify(t)})`); };
const runs = {
  async today() {
    const t = await start("today"); await t.on(); await t.now("open"); await t.open("open"); await t.works("open"); await t.locked("challenge");
    await t.p.click("#view .card:nth-of-type(2) li a >> nth=0"); await t.on(); await t.now("challenge"); await t.open("challenge"); await t.first("streak", /Open the Today page/); await t.works("challenge");
    if (shots) await t.p.screenshot({ path: shots + "/st-1.png" });
    await t.take("streak"); await t.on(); await t.open("streak"); await t.outlined("#view .card:nth-of-type(2) p.muted"); assert.match(t.p.url(), /#\/today$/);
  },
  async program() {
    const t = await start("program"); await t.p.click("#nav a[href='#/program']"); await t.on(); await t.works("open"); await t.locked("role"); await t.first("path", /Pick your role/); await t.p.click("[data-role='test']"); await t.open("role"); await t.works("role"); await t.open("path"); await t.works("path"); await t.works("stages");
    await t.locked("next"); await t.p.click("#path .btn"); await t.on(); await t.now("next"); await t.open("next");
  },
  async skills() {
    const t = await start("skills"); await t.p.click("#nav a[href='#/skills']"); await t.on(); await t.works("open"); await t.p.fill("#skillfind", "traceability"); await t.open("find"); await t.works("find");
    await t.locked("pick"); await t.p.click("[data-skill] a >> nth=0"); await t.on(); await t.open("pick"); await t.works("pick"); await t.open("check"); await t.works("check");
    await t.locked("tag"); await t.p.click(".skillpath a >> nth=0"); await t.on(); await t.open("tag"); await t.works("tag");
  },
  async quests() {
    const t = await start("quests"); await t.p.click("#nav a[href='#/quests']"); await t.on(); await t.works("map"); await t.locked("piece"); await t.p.click(".pieces button >> nth=2"); await t.now("piece"); await t.open("piece"); await t.works("piece");
    await t.p.click(".region[href='#/board/setr-pdr']"); await t.on(); await t.now("enter"); await t.open("enter"); await t.works("enter"); await t.first("list", /Open the world map/); await t.take("list"); await t.outlined("details.all summary"); await t.locked("list"); await t.p.click("details.all summary"); await t.open("list");
  },
  async board() {
    const t = await start("board", "#/board/setr-pdr"); await t.on(); await t.locked("roll"); await t.p.click(".roll"); await t.p.waitForSelector(".popcard"); await t.open("roll"); await t.works("roll"); await t.p.keyboard.press("Escape");
    await t.p.click(".board .space[data-space='ko-pdr-vague-connection']"); await t.now("tap"); await t.works("tap"); await t.locked("win"); await t.go("#/today"); await t.on("Today page"); await t.go("#/board/setr-pdr"); await t.on(); await t.now("win");
    await t.p.click(".board .space[data-space='ko-pdr-vague-connection']"); await t.p.click(".popcard a[data-main]"); await t.on(); await t.now("win"); await beat(t.p, "ko-pdr-vague-connection"); await t.p.click(".popcard.win a[data-main]"); await t.on(); await t.open("win");
  },
  async quest() {
    const t = await start("quest", "#/item/fit-together"); await t.on(); await t.locked("go"); await t.first("back", /Finish a step/); await t.first("chest", /every step/);
    const q = read("quests", "fit-together"); await t.p.click(".qsteps li:nth-child(2) .btn"); await t.on(); await t.open("go"); await t.works("go"); await beat(t.p, "ko-pdr-vague-connection"); await t.p.click(".popcard.win a[data-main]"); await t.on(); await t.now("back"); await t.open("back"); await t.works("back");
    await t.p.evaluate(() => 0); for (const s of q.steps) { await t.go("#/item/" + s.ref); if (s.ref.startsWith("ko-")) { if (!await t.p.$("main .tag.done")) await beat(t.p, s.ref); } else if (await t.p.$("text=I've got it")) await t.p.click("text=I've got it"); else await pass(t.p, s.ref); await t.p.waitForTimeout(60); }
    await t.go("#/item/fit-together"); await t.on(); await t.locked("chest"); await t.p.click("#view .chest button"); await t.open("chest");
  },
  // The first steps of this quest have no Go button: the panel must still make sense there
  async starter() {
    const t = await start("quest", "#/item/find-your-way"); await t.on(); await t.locked("go"); await t.take("back"); await t.outlined(".qsteps .cur button"); for (let i = 0; i < 2; i++) await t.p.click(".qsteps .cur button"); await t.locked("go");
    await t.p.click(".qsteps .cur .btn"); await t.p.waitForSelector(".tracker"); await t.on(); await t.now("go"); await t.open("go");
  },
  async lesson() {
    const t = await start("lesson"); await t.go("#/item/pdr-intro"); await t.on(); await t.now("read"); await t.locked("read"); await t.p.click(".decknav button:has-text('Next')"); await t.open("read"); await t.works("read"); await t.p.click(".decknav button:has-text('Back')");
    await t.first("wrong", /Go to the quiz/); if (shots) await t.p.screenshot({ path: shots + "/st-2.png" }); await t.take("wrong"); await t.p.waitForSelector(".dcard.quiz:not([hidden])"); await t.locked("wrong"); await t.first("right", /at least one wrong/); await pass(t.p, "pdr-intro", 1, false); await t.open("wrong"); await t.now("wrong"); await t.works("wrong"); await t.now("wrong");
    await t.locked("right"); await t.p.click("text=Play missed cards"); await t.now("right"); await t.open("right"); await t.locked("whole"); await t.p.click("text=See it as one page"); await t.open("whole"); await t.open("length");
  },
  async "best-after"() {
    const t = await start("best-after", "#/item/change-control"); await t.on(); await t.open("note"); await t.works("note"); await t.first("back", /follow its link/); await t.first("follow", /follow its link/); await t.p.click("#view .notice a"); await t.on(); await t.p.click("text=I've got it"); await t.open("follow"); await t.works("follow");
    await t.p.click(".popcard button:has-text('Stay here')"); await t.go("#/item/change-control"); await t.on(); await t.open("back");
  },
  async boss() {
    const t = await start("boss", "#/item/ko-pdr-heavy-surprise"); await t.on(); await t.locked("story"); await t.first("fix", /Win round 1/); await t.take("fix"); await t.outlined("#view .choices"); assert.match(t.p.url(), /heavy-surprise/);
    const x = read("exercises", "ko-pdr-heavy-surprise"); await t.p.click(`#view .choice:text-is(${JSON.stringify(x.failureMode.name)})`); await t.open("story"); await t.locked("fix"); await t.p.click(`#view .choice:text-is(${JSON.stringify(x.failureMode.fix)})`); await t.open("fix"); await t.open("fair");
  },
  async rate() {
    const t = await start("rate", "#/item/rate-a-software-requirement"), x = read("exercises", "rate-a-software-requirement"); await t.on(); await t.locked("rate"); await t.first("score", /Take your seat/); await t.first("agree", /Take your seat/); await t.p.click("text=Take your seat");
    for (const [n] of x.items.entries()) { for (const k of x.criteria.keys()) await t.p.click(`.dcard:not([hidden]) .ask >> nth=${k} >> .stamp >> nth=0`); if (!n) { await t.open("rate"); await t.locked("score"); } await t.p.click(".decknav button:has-text('Turn it over')"); if (!n) { await t.open("score"); await t.locked("rewrite"); } await t.p.click(".decknav button >> nth=1"); }
    await t.open("rewrite"); await t.open("agree");
  },
  async guides() {
    const t = await start("guides", "#/item/pdr-allocated-baseline"); await t.on("Lesson cards"); await t.p.click('.rv button:text-is("Your contract decides")'); await t.on(); await t.locked("box"); await t.p.click("text=See it as one page"); await t.open("box"); await t.locked("source"); await t.p.click("details.src summary"); await t.open("source");
  },
  async track() {
    const t = await start("track", "#/track/preliminary-design"); await t.on(); await t.open("tiers"); await t.first("choose", /Open Tracks/); await t.take("choose"); await t.p.waitForSelector("text=Make this my track"); await t.on(); await t.locked("choose"); await t.p.click("text=Make this my track >> nth=0"); await t.open("choose"); await t.first("capstone", /Open a track/); await t.take("capstone"); await t.open("capstone");
  },
  async levels() { const t = await start("levels"); await t.p.click("#nav a[href='#/badges']"); await t.on(); for (const s of ["bar", "badges", "names"]) await t.open(s); },
  async reference() { const t = await start("reference"); await t.p.click("#nav a[href='#/reference']"); await t.on(); for (const s of ["order", "pdr"]) await t.open(s); },
  async documents() {
    const t = await start("documents", "#/reference"); await t.p.click("#view a[href='#/documents']"); await t.on(); await t.locked("pick"); await t.p.click(".picks a[href='#/documents/PDR']"); await t.open("pick"); await t.open("right");
    assert.match(await t.p.textContent("#view .card >> nth=0"), /Design input.*SRS.*DI-IPSC-81433A.*Ready to approve.*Approved/s); await t.locked("report"); await t.p.click("#view a.btn[href='#/documents/report']"); await t.open("report");
    assert.equal(await t.p.locator("#view .matrix tbody tr:not(.grouprow) >> nth=0 >> .mx").count(), 9); await t.locked("copy"); await t.p.click("#view .report button"); await t.open("copy");
  },
  async progress() {
    const t = await start("progress", "#/settings"); await t.on(); await t.works("where"); await t.locked("erase"); await t.first("return", /points to keep/); await t.take("return"); await t.p.waitForSelector("#view .story"); await t.on(); await beat(t.p, "ko-pdr-vague-connection"); await t.locked("return"); await t.p.reload(); await t.on(); await t.now("return"); await t.open("return"); await t.works("return");
    await t.go("#/settings"); await t.p.click("text=Erase my progress"); await t.locked("erase"); await t.p.click("text=Press again"); await t.open("erase");
  },
  async panel() {
    const t = await start("panel", "#/item/pdr-intro"); await t.on("Lesson cards"); await t.pick("All features"); await t.p.click('.rv-list button:has-text("This panel")'); await t.on(); await t.locked("move"); await t.pick("Pop out"); await t.open("move"); await t.pick("Dock"); await t.first("save", /Open Content/);
    await t.go("#/item/pdr-interface-design"); await t.on(); await t.pick("Content"); await t.pick("Pick text to change"); await t.p.click("#view h2"); await t.p.fill("#rv-proposed", "New"); await t.p.click(".rv-save"); await t.p.click('.rv-tabs button:has-text("Features")'); await t.on(); await t.open("pick"); await t.open("save"); await t.locked("shot");
  },
  // On a phone: the bar opens on the step for this page, follows a tap, and takes you to what comes first
  async phone() {
    const { p } = await start("phone", "#/today", { width: 375, height: 740 }), bar = async re => { for (let i = 0; i < 60; i++) { if (re.test(await p.textContent(".rv-body"))) return; await p.waitForTimeout(50); } assert.fail(`${re}: ${await p.textContent(".rv-body")}`); };
    await p.click(".rv-open"); await bar(/Step 1 of 3: Open Today/); await p.click(".rv-up"); await p.click('.rv-side button:has-text("Test")'); await p.click(".rv-up");
    await p.click("#nav a[href='#/quests']"); await bar(/Step 1 of 4: Open Map/); await p.click('.rv .ok'); await p.waitForSelector('.rv .ok[aria-pressed="true"]'); await p.click(".region[href='#/board/setr-pdr']"); await bar(/Press Roll|Tap the PDR/); await p.click('.rv .ok'); await p.click("#nav a[href='#/tracks']"); await bar(/Step 2 of 3: Open Tracks/);
    await p.click("#nav a[href='#/quests']"); await p.click("details.all summary"); await p.click('a[href="#/item/pdr-intro"]'); await bar(/Step 1 of 5: Press Next/); await p.click('.rv-body button:text-is("Next")'); await bar(/Step 2 of 5.*First: Go to the quiz/); if (shots) await p.screenshot({ path: shots + "/st-3.png" });
    await p.click('.rv button:has-text("Take me there")'); await p.waitForSelector(".dcard.quiz:not([hidden])"); await bar(/You should see: The card turns over/); await p.waitForSelector("text=You are there. Now try the step."); assert.equal(await p.isDisabled(".rv .ok"), true); if (shots) await p.screenshot({ path: shots + "/st-4.png" });
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  }
};
/** Plays a lesson's quiz, missing the first `miss` questions. */
async function pass(p, id, miss = 0) {
  const l = read("lessons", id); if (await p.isVisible("text=Skip to the quiz")) await p.click("text=Skip to the quiz");
  for (const [i, q] of l.check.questions.entries()) { await p.click(`.dcard:not([hidden]) .choice >> nth=${i < miss ? (q.answer[0] + 1) % q.choices.length : q.answer[0]}`); await p.click(".decknav button >> nth=1"); }
  const stay = p.locator(".popcard button:has-text('Stay here')"); if (await stay.count()) await stay.click();
}
assert.deepEqual(features.map(f => f.id).filter(id => !runs[id]), [], "every feature is played here");
const out = await Promise.allSettled(Object.entries(runs).map(([n, f]) => f().catch(e => { throw new Error(`${n}: ${e.message.split("\n").slice(0, 4).join(" | ")}\n   ${e.stack.split("\n").filter(l => /review-steps/.test(l)).slice(0, 3).join("\n   ")}`); })));
await browser.close(); srv.close();
const bad = [...out.filter(r => r.status === "rejected").map(r => r.reason.message), ...problems]; if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`review steps OK (${features.length} features played)`);
