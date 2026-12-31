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
const ctx = await browser.newContext({ reducedMotion: "reduce" });   // the review test covers the animations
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
await page.waitForSelector(".qsteps"); assert.equal(await page.isDisabled(".chest button"), true);
await page.click("text=I did it"); await page.click("text=I did it"); await page.click('.qsteps a:has-text("Go")');
await expectText(".tracker", /Quest step 3 of 3: Find your way/); await page.click("text=I've got it"); await expectText(".popcard", /Space cleared!.*\+10 XP/s);
await page.click("text=Back to the quest"); await page.click(".chest button"); await expectText(".popcard", /Quest complete!.*\+20 XP.*opens up/s);
assert.equal(await xp(), 30);

// 2. concept: "Best after" shown for a concept whose prerequisite is not done, then learned
await page.goto(base + "#/item/change-control");
await expectText("main", /Best after/);
await page.click("text=I've got it");
assert.equal(await xp(), 40);

const lesson = JSON.parse(readFileSync("content/lessons/ssr-intro.json", "utf8"));
const rate = JSON.parse(readFileSync("content/exercises/rate-a-software-requirement.json", "utf8"));
const tracks = ["start-here", "one-project", "into-good-hands", "big-jobs-small-jobs", "plan-and-measure", "risk-and-choices", "find-the-need", "build-and-join", "software-requirements", "preliminary-design", "engineering-the-documentation", "design-to-evidence", "system-requirements-review", "system-functional-review", "production-and-service", "working-as-one-team"].map(id => JSON.parse(readFileSync(`content/tracks/${id}.json`, "utf8")));
const shown = ".dcard:not([hidden])";
// Play a lesson's quiz from its first card. `wrong` is how many questions to miss.
const answer = async (l, wrong = 0) => {
  await page.click("text=Skip to the quiz");
  for (const [i, q] of l.check.questions.entries()) {
    const miss = i < wrong; await page.click(`${shown} .choice >> nth=${miss ? (q.answer[0] + 1) % q.choices.length : q.answer[0]}`);
    await expectText(shown, miss ? /Not this time.*Answer: .*Why: /s : /Right!.*Why: /s); await page.click(".decknav button:has-text('" + (i === l.check.questions.length - 1 ? "See my score" : "Next question") + "')");
  }
};

// 3. lesson: cards turn, a missed quiz card comes back alone, and passing wins the prize
await page.goto(base + "#/item/ssr-intro"); await page.waitForSelector(".deck");
assert.equal(await page.$$eval(shown, x => x.length), 1); await expectText(".where", /Card 1 of 10/); assert.equal(await page.isDisabled(".decknav button:has-text('Back')"), true);
const first = await page.textContent(shown); await page.click(".decknav button:has-text('Next')"); await expectText(".where", /Card 2 of 10/); assert.notEqual(await page.textContent(shown), first);
await page.keyboard.press("ArrowRight"); await expectText(".where", /Card 3 of 10/); await page.keyboard.press("ArrowLeft"); await page.click(".decknav button:has-text('Back')"); await expectText(".where", /Card 1 of 10/);
await page.click("text=See it as one page"); assert.equal(await page.$$eval("main table tbody tr", r => r.filter(x => x.getClientRects().length).length), 4); assert.ok(await page.$(".callout.good")); assert.equal(await page.$$eval(".dcard.read", x => x.filter(y => y.hidden).length), 0); await page.click("text=See it as cards");
await answer(lesson, 1); await expectText("#result", /2 of 3 right. Not yet/); assert.equal(await xp(), 40);
await page.click("text=Play missed cards"); await expectText(shown, /Question 1 of 3/); await page.click(`${shown} .choice >> nth=${lesson.check.questions[0].answer[0]}`); await page.click("text=See my score");
await expectText("#result", /3 of 3 right. Passed/); await expectText(".popcard", /\+20 XP/); assert.equal(await xp(), 60);
await page.goto(base + "#/today"); await page.goto(base + "#/item/ssr-intro"); await expectText(".where", /Card 1 of 10/);
// 3b. a role table is tiles that turn over; extra practice is offered at the end
await page.goto(base + "#/item/pdr-every-role"); await page.click(".decknav button:has-text('Next')"); assert.equal(await page.$$eval(`${shown} .flip`, x => x.length), 10);
assert.equal(await page.isVisible(`${shown} .flip .back`), false); await page.click(`${shown} .flip >> nth=0`); await page.waitForSelector(`${shown} .flip >> nth=0 >> .back`, { state: "visible" }); assert.equal(await page.isVisible(`${shown} .flip >> nth=1 >> .back`), false);

// 3c. DID numbers are links to the official record, in a new tab: under a turned card, in the sources, in a table and in the document list
const official = /^DI-[A-Z]{4}-\d{5}[A-Z]? https:\/\/quicksearch\.dla\.mil\/\S+ident_number=\d+ _blank noopener noreferrer$/;
await page.goto(base + "#/item/pca-documents"); await page.waitForSelector(`${shown} .flip`);
assert.equal(await page.isVisible(`${shown} .tile-did >> nth=0`), false); await page.click(`${shown} .flip >> nth=0`); assert.equal(await page.isVisible(`${shown} .tile-did >> nth=0`), true);
for (const [hash, sel] of [["#/item/pca-documents", ".tile-did a"], ["#/item/pca-documents", ".src a"], ["#/documents/PDR", ".doc a"], ["#/documents/report", ".report table a"], ["#/reference", ".sources a"]]) {
  await page.goto(base + hash); await page.waitForSelector(sel, { state: "attached" });
  const found = await page.$$eval(sel, x => x.map(a => [a.textContent, a.href, a.target, a.rel].join(" "))); assert.ok(found.length); for (const x of found) assert.match(x, official);
}
assert.equal((await page.$$("button a, a a, label a, summary a")).length, 0);

// 4. judge's table: every question needs a stamp, the card turns over, and all wrong earns no XP but still counts as done
const judge = async (x, pick) => {
  await page.goto(base + "#/item/" + x.id); await page.click("text=Take your seat");
  for (const [n, it] of x.items.entries()) {
    await expectText(shown, new RegExp(`Statement ${n + 1} of ${x.items.length}`));
    for (const [k, c] of x.criteria.entries()) await page.click(`${shown} .ask >> nth=${k} >> .stamp:text-is("${pick(it, c)}")`);
    await page.click(".decknav button:has-text('Turn it over')"); await expectText(`${shown} .verdict`, /match/); await page.click(n === x.items.length - 1 ? "text=See my score" : "text=Next statement");
  }
};
await page.goto(base + "#/item/rate-a-software-requirement"); await expectText("main", /A pump that spins too fast can burst/);
await page.click("text=Take your seat"); assert.equal(await page.isDisabled("text=4 more to stamp"), true); await page.click(`${shown} .stamp >> nth=0`); await expectText(".decknav", /3 more to stamp/); await page.click(`${shown} .stamp >> nth=1`); await expectText(".decknav", /3 more to stamp/);
await page.click(".decknav button:has-text('Back')");
await judge(rate, (it, c) => c.options.find(o => o !== it.expert[c.id]));
await expectText("#result", /Judge in training.*0 of 24/s); assert.match(await page.textContent(".deck"), /Better: .*pump speed within 1%/);
// 5. boss battle: a wrong card costs a heart and a quarter of the prize, then both rounds are won
const boss = id => JSON.parse(readFileSync(`content/exercises/${id}.json`, "utf8"));
const card = async t => page.locator(".choice", { hasText: t }).click();
const fight = async id => { const b = boss(id); await page.goto(base + "#/item/" + id); await expectText("main h2", new RegExp(b.title.replace(/[?]/g, "."))); await card(b.failureMode.name); await card(b.failureMode.fix); await expectText(".arena", /Boss beaten!/); };
{
  const b = boss("ko-untraced-requirements"); await page.goto(base + "#/item/" + b.id); await expectText(".arena", /What is wrong here/);
  await card(boss(b.decoys[0]).failureMode.name); await expectText(".log", /blocks it/); assert.equal(await page.$$eval(".hearts .on", x => x.length), 2);
  await card(boss(b.decoys[1]).failureMode.name); assert.equal(await page.$$eval(".hearts .on", x => x.length), 1);
  await card(b.failureMode.name); await expectText(".arena", /How do you fix it/); await card(b.failureMode.fix); await expectText(".popcard", /\+15 XP/);
  await page.keyboard.press("Escape"); await expectText(".arena", /Why it fails/); await page.click("text=Fight again"); await card(b.failureMode.name); await card(b.failureMode.fix); await expectText("#toast", /\+15 XP/);
}

// 6. progress persists across reload
const before = await xp();
await page.reload(); await page.waitForSelector("h2");
assert.equal(await xp(), before);
assert.equal(before, 90); // 20 quest + 20 two concepts + 20 lesson + 0 all-wrong rating + 30 boss

// 6a. the program page: five stages, ten roles, and a path that is remembered
await go("#/program"); await expectText("main h2", /The program/); assert.equal(await page.$$eval(".stages > li", x => x.length), 5); assert.equal(await page.$$eval(".roles button", x => x.length), 10);
assert.equal(await page.$$eval(".gates > li", x => x.length), 12); assert.equal(await page.$$eval(".gates .soon", x => x.length), 0);
await page.click('[data-role="software"]'); await expectText(".rolename", /Software design engineer/); assert.equal(await page.$$eval(".path > li", x => x.length), tracks.length);
await page.reload(); await expectText(".rolename", /Software design engineer/); assert.equal(await page.$$eval(".tag.whole", x => x.length), 11);
await page.click('#path a:has-text("Next on my path")'); await expectText("main h2", /What is systems engineering/);

// 6a2. a project chapter: the task for the chosen role comes first, and a Workbench file is checked in the page
const toWork = async id => { await go("#/item/" + id); while (!(await page.isVisible(".dcard.work"))) await page.click(".decknav button:has-text('Next')"); };
await toWork("proj-shares"); await expectText(".work-role", /Software design engineer/); assert.match(await page.getAttribute(".dcard.work a", "href"), /\?tab=requirements$/);   // never loads the pack over the learner's work
const pump = JSON.parse(readFileSync("tests/fixtures/pump-project.json", "utf8")), give = d => page.setInputFiles(".work-file", { name: "export.json", mimeType: "application/json", buffer: Buffer.from(typeof d === "string" ? d : JSON.stringify(d)) });
await give("not json"); await expectText(".work-result", /can't read that file/); await give(pump); await expectText(".work-result", /All of it is there/);
pump.requirements.find(r => /^The software shall send the stop signal within/.test(r.statement)).typeDetails.performanceParameters[0].targetValue = "0.2"; await give(pump); await expectText(".work-result", /To do: The shares add up to 0.65 seconds/);
await toWork("proj-promise"); await expectText(".work-save", /Save it first/); assert.match(await page.getAttribute(".dcard.work a", "href"), /\?tab=requirements&starterPack=pump-test-stand-start$/); await give(pump); await expectText(".work-result", /All of it is there/);

// 6a3. skills: find one by its usual name, follow it into a lesson, and back by the tag
await page.goto(base + "#/skills"); await expectText("main h2", /^Skills$/); assert.equal(await page.$$eval("[data-skill]", x => x.length), 36);
await page.fill("#skillfind", "functional decomposition"); await expectText("[role=status]", /1 of 36 skills/); assert.equal(await page.$$eval("[data-skill]", x => x.length), 1); await page.click("[data-skill] a");
await expectText("main h2", /System Architecting/); await page.click('.skillpath a[href="#/item/sfr-break-it-down"]'); await expectText(".skilltag", /Skill: System Architecting/); await page.click(".skilltag a"); await expectText("main h2", /System Architecting/);
await page.goto(base + "#/skill/coaching-and-mentoring"); await expectText("main", /None yet\. This is a gap/); await page.goto(base + "#/skill/nope"); await expectText("main", /not|find/i);

// 6b. map and board: the die moves the piece to an open space of the stage and opens its card; the piece stays there
await page.goto(base + "#/quests"); await expectText("main h2", /World map/); assert.equal(await page.$$eval(".region", x => x.length), 20); assert.equal(await page.$$eval(".region:not(.fog)", x => x.length), 20);
await page.click('.pieces button[aria-label="Fox"]'); await page.waitForSelector('.pieces button[aria-label="Fox"][aria-pressed="true"]');
await page.click('.region[href="#/board/setr-pdr"]'); await expectText("main h2", /PDR/); assert.equal(await page.$$eval(".board .space", x => x.length), 29);
for (let i = 0; i < 3; i++) {
  await page.click(".roll"); await page.waitForSelector(".popcard"); await expectText(".said", /You rolled [1-6]\. You are on: /);
  const at = (await page.getAttribute(".popcard a.btn", "href")).split("/").pop(); assert.ok(tracks.find(t => t.id === "preliminary-design").tiers[0].steps.includes(at), "roll stays in the stage: " + at);
  await page.click('.popcard button:has-text("Close")');
  const near = await page.evaluate(id => { const c = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, a = c(document.querySelector(".pawn")), b = c(document.querySelector(`[data-space="${id}"] .tile`)); return Math.hypot(a[0] - b[0], a[1] - b[1]); }, at);
  assert.ok(near < 90, "piece stands on the space: " + near);
}
await page.click('[data-space="pdr-exit"]'); await page.click(".popcard a.btn"); await expectText("main h2", /Closing|PDR/); await page.goto(base + "#/board/setr-pdr"); await page.reload(); await page.waitForSelector(".pawn");
assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("seqa-progress-v1"))).p, 3);
await go("#/board/setr-nope"); await expectText("main h2", /Not found/);

// 7. track: capstone locked until steps done, then code shown
for (const track of tracks) {
await page.goto(base + "#/track/" + track.id);
await expectText("main h2", new RegExp(track.title));
await page.waitForSelector("text=/remaining step/");
assert.equal(await page.isDisabled("text=/remaining step/"), true);
for (const id of track.tiers.flatMap(t => t.steps)) {
  await page.goto(base + "#/item/" + id);
  const at = await page.waitForSelector("main h2"); assert.ok(at);
  assert.doesNotMatch(await page.textContent("main"), /\[object|undefined|null/, id);
  assert.equal(await page.$$eval("main svg path", x => x.filter(p => !p.getAttribute("d") || /undefined|NaN/.test(p.outerHTML)).length), 0, "broken picture on " + id);
  if (await page.$("main .tag.done")) continue;
  if (id.startsWith("ko-")) await fight(id);
  else if (id.startsWith("rate-")) {
    const x = JSON.parse(readFileSync(`content/exercises/${id}.json`, "utf8")), n = x.items.length * x.criteria.length;
    await judge(x, (it, c) => it.expert[c.id]); await expectText("#result", new RegExp(`Head judge.*${n} of ${n}`, "s"));
  }
  else if (/^(start|risk|choice|size|plan|cost|num|real|give|end|good|proj|asr|team|docs|srr|sfr|prr|pca|isr|ssr|pdr|cdr|sir|trr|svr)-/.test(id)) { await answer(JSON.parse(readFileSync(`content/lessons/${id}.json`, "utf8"))); await expectText("#result", /Passed/); }
  else {   // a quest: its pages tick themselves; the rest are ticked by hand
    for (const s of JSON.parse(readFileSync(`content/quests/${id}.json`, "utf8")).steps.filter(s => s.ref && /^ko-/.test(s.ref))) { await fight(s.ref); }
    for (const s of JSON.parse(readFileSync(`content/quests/${id}.json`, "utf8")).steps.filter(s => s.ref && /^rate-|^requirements-|^interface-|^system-requirements$|^function-allocation$|^n2-diagram$|^physical-audit$|^connection-ownership$/.test(s.ref))) { await page.goto(base + "#/item/" + s.ref); if (await page.$("main .tag.done")) continue; if (await page.$("text=I've got it")) await page.click("text=I've got it"); else await judge(JSON.parse(readFileSync(`content/exercises/${s.ref}.json`, "utf8")), (it, c) => it.expert[c.id]); }
    await page.goto(base + "#/item/" + id); await page.waitForSelector(".qsteps"); while (await page.$('.qsteps button:has-text("I did it")')) await page.click('.qsteps button:has-text("I did it")');
    await page.click(".chest button"); await expectText(".popcard", /Quest complete/);
  }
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
assert.equal(await page.$$eval("main .card[id^=setr-]", c => c.length), 12);

// 7b2. a page opened from far down a list starts at its top
await page.goto(base + "#/quests"); await page.click("details.all summary");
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
for (const h of ["#/program", "#/board/foundations", "#/item/start-people", "#/item/asr-scoring", "#/item/rate-a-need", "#/board/setr-asr", "#/board/setr-sir", "#/board/risk", "#/item/risk-grid", "#/item/risk-safety", "#/item/rate-on-the-grid", "#/item/choice-push", "#/item/sir-plan", "#/item/rate-a-join-step", "#/item/ssr-documents", "#/item/rate-a-software-requirement", "#/item/pdr-documents", "#/item/srr-documents", "#/item/sfr-documents", "#/item/sfr-n2", "#/item/prr-suppliers", "#/item/team-who-decides", "#/board/program", "#/board/documentation", "#/item/docs-top", "#/item/docs-change", "#/documents/SRR", "#/item/pca-part-by-part", "#/item/isr-changes", "#/board/setr-isr", "#/board/setr-sfr", "#/item/srr-requirement-grows", "#/item/pdr-interface-design", "#/item/ko-pdr-black-box", "#/item/fit-together", "#/board/setr-pdr", "#/quests", "#/reference"]) {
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
