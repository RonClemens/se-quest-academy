// Browser check of the Guide / Test panel. Run after: node tools/build.mjs --review && node tools/review-shots.mjs
//   NODE_PATH=/opt/node22/lib/node_modules node tests/review-browser.mjs [screenshot folder]
import http from "node:http";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const root = new URL("../dist-review", import.meta.url).pathname, types = { html: "text/html", js: "text/javascript", css: "text/css", jpg: "image/jpeg" };
const srv = http.createServer((q, r) => { const p = q.url === "/" ? "/index.html" : q.url.startsWith("/_blob/") ? "/review/shots/today.jpg" : q.url; try { const b = readFileSync(root + p); r.writeHead(200, { "content-type": types[p.split(".").pop()] ?? "text/plain" }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`, shots = process.argv[2];
const browser = await chromium.launch(), problems = [];
// Stand-in for the hosted store: frozen snapshots, a slow first answer, and "outside" writes like Claude's replies.
const mock = () => {
  const cols = JSON.parse(sessionStorage.getItem("mock") ?? '{"edits":{},"reviews":{},"features":{}}'), subs = {};
  const fire = (c, fromCache = false) => { sessionStorage.setItem("mock", JSON.stringify(cols)); const docs = Object.keys(cols[c]).sort().map(id => ({ id, exists: true, data: () => Object.freeze(structuredClone(cols[c][id])) })); (subs[c] ?? []).forEach(f => f({ docs, size: docs.length, empty: !docs.length, metadata: { fromCache } })); };
  window.mock = { cols, fail: false, outside: (c, id, v) => { cols[c][id] = { ...cols[c][id], ...v }; fire(c); } };
  const db = { doc: p => { const [c, id] = p.split("/"); return { set: async v => { if (window.mock.fail) throw { code: "unavailable" }; cols[c][id] = structuredClone(v); fire(c); }, delete: async () => { delete cols[c][id]; fire(c); } }; },
    collection: c => ({ onSnapshot: f => { (subs[c] ??= []).push(f); setTimeout(() => fire(c, true), 20); setTimeout(() => fire(c), 120); } }) };
  Object.defineProperty(window, "claude", { value: { use: async n => n === "db" ? db : n === "assets" ? { upload: async b => { await new Promise(r => setTimeout(r, 60)); if (window.mock.fail) throw new Error("Too many uploads"); (window.mock.sent ??= []).push({ type: b.type, size: b.size }); return { id: "pic" + window.mock.sent.length }; }, delete: async id => { (window.mock.gone ??= []).push(id); } } : null } });
};
async function open(width, height, withDb = true) {
  const p = await browser.newPage({ viewport: { width, height }, hasTouch: width <= 640, isMobile: width <= 640 });
  p.on("pageerror", e => problems.push(String(e))); p.on("console", m => { if (m.type() === "error") problems.push(m.text()); });
  if (withDb) await p.addInitScript(mock);
  await p.goto(base); await p.waitForSelector(".rv-tabs button", { state: "attached" });
  if (withDb && width > 640) await p.waitForSelector("text=Changes save as you go.");
  return p;
}
const has = async (p, sel, re) => { for (let i = 0; i < 60; i++) { if (re.test(await p.textContent(sel) ?? "")) return; await p.waitForTimeout(50); } assert.fail(`${sel} lacks ${re}: ${(await p.textContent(sel)).slice(0, 300)}`); };
const cols = p => p.evaluate(() => structuredClone(window.mock.cols));
const tab = (p, n) => p.click(`${/^(Guide|Test)$/.test(n) ? ".rv-side" : ".rv-tabs"} button:has-text("${n}")`);
const pick = async (p, sel) => { await p.click('.rv button:has-text("Pick text to change")'); await p.click(sel); };

const p = await open(1280, 860);
// Docked beside the app, which still works
const view = await p.locator("#view").boundingBox(), pane = await p.locator(".rv").boundingBox();
assert.ok(view.x + view.width <= pane.x + 1, "app and docked panel do not overlap");
// It opens on the feature of the page you are on; the list has the rest. Steps, screenshot, and Show me in the live app
await has(p, ".rv-body", /The start page/); await p.click('.rv button:has-text("All features")'); await has(p, ".rv-body", /Lesson cards and quiz/); await p.click('.rv-list button:has-text("Boss battle")'); await has(p, ".rv-body", /How to use it/); await p.waitForFunction(() => document.querySelector(".rv-shot")?.naturalWidth > 0);
if (shots) await p.screenshot({ path: shots + "/rv-feature.png" });
await p.click(".rv-shotbtn"); await p.waitForSelector(".rv-big"); await p.click(".rv-big"); await p.waitForSelector(".rv-big", { state: "detached" });
await p.click('.rv-steps li:nth-child(2) button:has-text("Take me there")'); await p.waitForSelector("#view .choices.rv-show"); await has(p, "#view h2", /vague connection/);
// Same feature in Test: works, then a problem with a note; the reply comes back to the step
await tab(p, "Test"); await has(p, ".rv-body", /Try each step/); assert.equal(await p.isDisabled(".rv-steps li:nth-child(1) .ok"), true); await p.click("#view .choice >> nth=0"); await p.click(".rv-steps li:nth-child(1) .ok"); await p.waitForSelector('.rv-steps li:nth-child(1) .ok[aria-pressed="true"]');
if (shots) await p.screenshot({ path: shots + "/rv-feature-test.png" });
await p.click(".rv-steps li:nth-child(2) .bad"); await p.fill("#rv-note", "Nothing opened"); await p.click('.rv button:has-text("Save")'); await p.waitForSelector('.rv-steps li:nth-child(2) .bad[aria-pressed="true"]');
let c0 = await cols(p); assert.deepEqual(c0.features.boss.steps, { story: "ok", fix: "bad" }); const [k0, e0] = Object.entries(c0.edits)[0]; assert.equal(e0.feature, "boss"); assert.equal(e0.step, "fix"); assert.equal(e0.screen, "1280x860");
await p.evaluate(k => window.mock.outside("edits", k, { status: "applied", reply: "Fixed." }), k0); await has(p, ".rv-body", /Fixed\. Please test this step again/);
await p.evaluate(k => { delete window.mock.cols.edits[k]; window.mock.outside("reviews", "x", { verdict: null }); }, k0); await tab(p, "Guide"); await tab(p, "Content");
await p.click('nav a:has-text("Map")'); await p.click("details.all summary"); await p.click('a[href="#/item/pdr-intro"]'); await has(p, ".rv-body", /What the PDR is for/);
if (shots) await p.screenshot({ path: shots + "/rv-guide.png" });
// Pick a paragraph, change it: saved, and shown in the page at once
await p.click("text=See it as one page");
await pick(p, "#view p:has-text('Until now, the reviews asked')");
assert.match(await p.inputValue("#rv-proposed"), /\*\*what\*\* the system must do/);
await p.fill("#rv-proposed", "Earlier reviews asked **what** the system must do.\n\nThis one asks how."); await p.fill("#rv-note", "Shorter");
if (shots) await p.screenshot({ path: shots + "/rv-edit.png" });
await p.click('.rv button:has-text("Save")');
await has(p, "#view", /Earlier reviews asked what the system must do/); await has(p, "#view", /This one asks how/);
let e = Object.values((await cols(p)).edits)[0];
assert.equal(e.item, "pdr-intro"); assert.equal(e.path, "body"); assert.equal(e.block, 0); assert.equal(e.status, "open"); assert.match(e.original, /^Until now/); assert.equal(e.note, "Shorter");
// Picking changed text goes back to the same edit
await pick(p, "#view p:has-text('This one asks how')"); assert.match(await p.inputValue("#rv-proposed"), /^Earlier reviews/); await p.click('.rv button:has-text("Cancel")');
// Table cell, callout, title, quiz choice and guide land on the right field
await p.goto(base + "#/item/pdr-allocated-baseline"); await has(p, "#view h2", /allocated baseline/);
for (const [sel, path, text] of [["#view td:has-text('How each item is built')", "body", /^\| Baseline/], ["#view .callout.note", "body", /^> note: Think/], ["#view h2", "title", /^The allocated baseline$/], ["#view .choice:has-text('How each part is manufactured')", "check/questions/0/choices/2", /manufactured/], ["#view .guidance td:has-text('MIL-HDBK-61')", "guidance/options/1/name", /^MIL-HDBK-61/], ["#view .dcard.quiz:not([hidden]) .prompt", "check/questions/0/prompt", /fix\?$/]]) {
  await pick(p, sel); assert.match(await p.inputValue("#rv-proposed"), text, sel);
  await p.fill("#rv-note", "at " + path); await p.click('.rv button:has-text("Save")'); await p.waitForSelector("#rv-note", { state: "detached" });
  assert.equal(Object.values((await cols(p)).edits).find(x => x.note === "at " + path)?.path, path, sel);
  if (path !== "title") await p.evaluate(n => { for (const [k, v] of Object.entries(window.mock.cols.edits)) if (v.note === n) delete window.mock.cols.edits[k]; window.mock.outside("edits", "zz", { item: "gone", status: "declined", label: "x", at: "0" }); }, "at " + path);
}
// Picking does not press the app's own controls; when off, the quiz works
assert.equal(await p.$$eval("#view .verdict", x => x.length), 0); await p.click("#view .dcard.quiz:not([hidden]) .choice >> nth=0"); assert.equal(await p.$$eval("#view .verdict", x => x.length), 1);
// Screenshots: several at once, smaller, with or without a note; a failed one says so; removed and cancelled ones are deleted
const pic = { name: "a.png", mimeType: "image/png", buffer: Buffer.from((await p.evaluate(() => { const c = document.createElement("canvas"); c.width = 3000; c.height = 1500; c.getContext("2d").fillRect(0, 0, 9, 9); return c.toDataURL("image/png"); })).split(",")[1], "base64") }, shotsOf = async () => Object.values((await cols(p)).edits).find(x => x.feature === "boss")?.shots;
await tab(p, "Features"); await p.click('.rv button:has-text("All features")'); await p.click('.rv-list button:has-text("Boss battle")'); await tab(p, "Test"); await p.click(".rv-steps li:nth-child(1) .bad"); await p.fill("#rv-note", "");
await p.setInputFiles("#rv-file", [pic, pic]); assert.equal(await p.isDisabled(".rv-add"), true); await p.waitForFunction(() => document.querySelectorAll(".rv-thumb img").length === 2); await p.waitForFunction(() => [...document.querySelectorAll(".rv-thumb img")].every(i => i.naturalWidth)); assert.equal((await p.evaluate(() => window.mock.sent))[0].type, "image/jpeg");
if (shots) await p.screenshot({ path: shots + "/rv-shots.png" });
await p.click(".rv-thumb >> nth=0"); await p.click(".rv-big"); await p.click(".rv-save"); await p.waitForSelector(".rv-save", { state: "detached" }); assert.deepEqual(await shotsOf(), ["pic1", "pic2"]);
await tab(p, "Feedback"); assert.equal(await p.$$eval(".rv-edit .rv-thumb", x => x.length), 2); await p.click('.rv-edit:has(.rv-thumb) button:has-text("Change")'); await p.click('[aria-label="Remove screenshot 1"]'); await p.setInputFiles("#rv-file", pic); await p.waitForFunction(() => window.mock.sent.length === 3 && document.querySelectorAll(".rv-thumb").length === 2); await p.click('.rv button:has-text("Cancel")'); assert.deepEqual(await shotsOf(), ["pic1", "pic2"]); assert.deepEqual(await p.evaluate(() => window.mock.gone), ["pic3"]);
await tab(p, "Feedback"); await p.click('.rv-edit:has(.rv-thumb) button:has-text("Change")'); await p.evaluate(() => { window.mock.fail = true; }); await p.fill("#rv-note", "Kept"); await p.setInputFiles("#rv-file", pic); await has(p, ".rv-status", /not added: Too many uploads/); assert.equal(await p.inputValue("#rv-note"), "Kept"); await p.evaluate(() => { window.mock.fail = false; });
await p.click('[aria-label="Remove screenshot 1"]'); await p.click(".rv-save"); await p.waitForSelector(".rv-save", { state: "detached" }); assert.deepEqual(await shotsOf(), ["pic2"]); assert.deepEqual(await p.evaluate(() => window.mock.gone), ["pic3", "pic1"]);
await tab(p, "Feedback"); const del = p.locator('.rv-edit:has(.rv-thumb) button').last(); await del.click(); await del.click(); await p.waitForSelector(".rv-edit .rv-thumb", { state: "detached" }); assert.deepEqual(await p.evaluate(() => window.mock.gone), ["pic3", "pic1", "pic2"]); await tab(p, "Content"); await p.goto(base + "#/item/pdr-allocated-baseline");
// The question for the owner
await p.goto(base + "#/item/srr-documents"); 
await tab(p, "Guide"); await has(p, ".rv-body", /first draft move to the SRR/); await p.click('.rv button:has-text("Answer")'); await p.fill("#rv-note", "Yes, move it"); await p.click('.rv button:has-text("Save")');
await p.waitForSelector("#rv-note", { state: "detached" }); assert.match(Object.values((await cols(p)).edits).find(x => x.note === "Yes, move it").question, /interface control documents/); await p.goto(base + "#/item/pdr-allocated-baseline"); await has(p, "#view h2", /allocated baseline/);
// Test results
await tab(p, "Test"); await p.click(".rv label:has-text('The facts are right')"); await p.click('.rv button:has-text("Looks right")'); await p.waitForSelector('.rv button[aria-pressed="true"]');
let r = (await cols(p)).reviews["pdr-allocated-baseline"]; assert.equal(r.verdict, "ok"); assert.equal(r.checks.facts, true);
await p.evaluate(() => window.mock.outside("reviews", "pdr-allocated-baseline", { print: "old" })); await has(p, ".rv-body", /changed after you tested it/);
// A reply arrives while typing: the text being typed is safe; a failed save keeps it too
await tab(p, "Feedback"); await p.click('.rv button:has-text("Pick text to change")'); await p.click("#view h2"); await p.fill("#rv-proposed", "My new title");
const id = Object.entries((await cols(p)).edits).find(([, v]) => v.path === "body" && v.item === "pdr-intro")[0];
await p.evaluate(i => window.mock.outside("edits", i, { status: "question", reply: "Do you mean every review?" }), id); assert.equal(await p.inputValue("#rv-proposed"), "My new title");
await p.evaluate(() => { window.mock.fail = true; }); await p.click('.rv button:has-text("Save")'); await has(p, ".rv-status", /Not saved/); assert.equal(await p.inputValue("#rv-proposed"), "My new title");
await p.evaluate(() => { window.mock.fail = false; }); await p.click('.rv button:has-text("Save")'); await has(p, "#view h2", /My new title/); await has(p, ".rv-body", /Do you mean every review\?/);
if (shots) await p.screenshot({ path: shots + "/rv-list.png" });
// Reload: still there. Switch the preview off: the page shows the published text
await p.reload(); await has(p, "#view h2", /My new title/); await tab(p, "Feedback"); await p.click(".rv label:has-text('Show my changes')"); await has(p, "#view h2", /^The allocated baseline$/);
// Pop out, drag, dock, hide
await p.click('.rv button:has-text("Pop out")'); const b1 = await p.locator(".rv").boundingBox(); await p.mouse.move(b1.x + 60, b1.y + 15); await p.mouse.down(); await p.mouse.move(b1.x - 140, b1.y + 75, { steps: 4 }); await p.mouse.up();
const b2 = await p.locator(".rv").boundingBox(); assert.ok(Math.abs(b1.x - b2.x - 200) < 3 && Math.abs(b2.y - b1.y - 60) < 3, JSON.stringify([b1, b2])); assert.equal(await p.evaluate(() => getComputedStyle(document.body).paddingRight), "0px");
if (shots) await p.screenshot({ path: shots + "/rv-float.png" });
await p.click('.rv button:has-text("Dock")'); await p.click('.rv button:has-text("Hide")'); assert.equal(await p.isVisible(".rv"), false); await p.click(".rv-open"); assert.equal(await p.isVisible(".rv"), true);
// Reference page: the card decides the item
await p.goto(base + "#/reference"); await has(p, "#view h2", /Review reference/); await tab(p, "Guide"); await pick(p, "#setr-pdr li:has-text('Weight, power and space have margin')"); assert.match(await p.inputValue("#rv-proposed"), /margin/); await has(p, ".rv-body", /Done when/);
// Phone: starts closed with the whole app in view; a feature becomes a slim bar with one step
const m = await open(375, 780), box = () => m.locator(".rv").boundingBox(), slim = async max => { const h = (await box()).height; assert.ok(h > 120 && h < max, "bar height " + h); assert.ok(await m.evaluate(() => { const b = document.querySelector(".rv-body"); return b.scrollHeight <= b.clientHeight + 1; }), "bar text is cut off"); }; assert.equal(await m.isVisible(".rv"), false); if (shots) await m.screenshot({ path: shots + "/ph-1.png" });
await m.click(".rv-open"); await has(m, ".rv-status", /Changes save as you go/); await has(m, ".rv-body", /Step 1 of 3: Open Today/); await m.click(".rv-up"); assert.equal((await box()).height, 780); await tab(m, "Test"); await m.click('.rv button:has-text("All features")'); if (shots) await m.screenshot({ path: shots + "/ph-2.png" });
await m.click('.rv-list button:has-text("Boss battle")'); await has(m, "#view h2", /vague connection/); await has(m, ".rv-body", /Step 1 of 3/); await slim(260); await m.locator("#view .choice").first().click();
await m.click('.rv button:has-text("Works")'); await m.waitForSelector('.rv .ok[aria-pressed="true"]'); await has(m, ".rv-status", /Saved/); await m.click('.rv button:has-text("Next")'); await has(m, ".rv-body", /Step 2 of 3/);
if (await m.$('.rv button:has-text("Take me there")')) { await has(m, ".rv-body", /First: Win round 1/); await m.click('.rv button:has-text("Take me there")'); } else await m.click('.rv button:has-text("Show me")'); await m.waitForSelector("#view .choices.rv-show"); if (shots) await m.screenshot({ path: shots + "/ph-3.png" });
await m.locator(".choice:not(:disabled)").first().click(); await has(m, ".log", /./);   // the app works above the bar
await m.click('.rv button:has-text("Problem")'); await m.waitForSelector("#rv-note"); assert.equal((await box()).height, 780); if (shots) await m.screenshot({ path: shots + "/ph-4.png" });
await m.fill("#rv-note", "Too small"); await m.setInputFiles("#rv-file", [pic]); await m.waitForFunction(() => document.querySelector(".rv-thumb img")?.naturalWidth); if (shots) await m.screenshot({ path: shots + "/ph-shot.png" }); await m.click('.rv button:has-text("Save")'); await has(m, ".rv-body", /Step 2 of 3/); await slim(300); const mc = await cols(m); assert.deepEqual(mc.features.boss.steps, { story: "ok", fix: "bad" }); assert.equal(Object.values(mc.edits)[0].screen, "375x780");
await m.click(".rv-up"); await has(m, ".rv-body", /Try each step/); await m.waitForSelector(".rv-shot"); if (shots) await m.screenshot({ path: shots + "/ph-5.png" });
await m.click(".rv-up"); await has(m, ".rv-body", /Step 2 of 3/);
await m.tap(".rv-up"); assert.equal((await box()).height, 780); await m.tap(".rv-up"); await slim(300); await m.tap('.rv button:has-text("Hide")'); assert.equal(await m.isVisible(".rv"), false); await m.tap(".rv-open"); await slim(300);
const cdp = await m.context().newCDPSession(m), touch = (type, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: y == null ? [] : [{ x: 40, y }] });
const swipe = async dy => { const y = (await box()).y + 20; await touch("touchStart", y); for (const k of [.25, .5, .75, 1]) await touch("touchMove", y + dy * k); await touch("touchEnd"); await m.waitForTimeout(80); };
await swipe(-200); assert.equal((await box()).height, 780); await swipe(200); await slim(300); await swipe(100); assert.equal(await m.isVisible(".rv"), false);
await m.click(".rv-open"); await has(m, ".rv-body", /Step 2 of 3/); await m.click('.rv button:has-text("Next")'); await m.click('.rv button:has-text("Done")'); await has(m, ".rv-body", /Pick a feature/);
// Phone: every feature's bar leaves most of a small phone's screen to the app, with nothing cut off
await m.setViewportSize({ width: 360, height: 640 });
for (let i = 0; i < 14; i++) { await m.locator(".rv-list button").nth(i).click(); for (let k = 0; k < 5; k++) { await slim(640 * 0.42); assert.ok(await m.evaluate(() => [...document.querySelectorAll(".rv button")].every(b => !b.getClientRects().length || b.getBoundingClientRect().right <= innerWidth)), `feature ${i} step ${k}: cut off`); const nx = m.locator('.rv-body button:text-is("Next")'); if (await nx.count()) await nx.click(); else break; } await m.click('.rv-body button:text-is("Done")'); }
await m.setViewportSize({ width: 375, height: 780 });
// Phone: a link to another page shows that page; the panel comes back for it
await m.click(".rv-list button >> nth=0"); await m.click(".rv-up"); await tab(m, "Content"); await m.goto(base + "#/item/pdr-interface-design"); await m.waitForSelector(".rv", { state: "hidden" }); await m.click(".rv-open"); await has(m, ".rv-body", /Interfaces you can build to/);
assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= 375), "phone width"); if (shots) await m.screenshot({ path: shots + "/rv-phone.png" });
await m.click('.rv button:has-text("Pick text to change")'); assert.equal(await m.isVisible(".rv"), false); await m.click("#view p:has-text('Earlier reviews named')"); assert.match(await m.inputValue("#rv-proposed"), /^Earlier reviews named/);
// No store: says so, still works in this browser
const n = await open(1000, 700, false); await has(n, ".rv-status", /this browser only/); await n.goto(base + "#/item/pdr-exit"); await tab(n, "Content"); await tab(n, "Test"); await n.click('.rv button:has-text("Needs changes")'); await n.waitForSelector('.rv button[aria-pressed="true"]');
assert.deepEqual(problems, []);
await browser.close(); srv.close(); console.log("review browser OK");
