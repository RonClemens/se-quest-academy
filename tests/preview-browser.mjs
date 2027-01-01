// Browser test of the package preview. Run after node tools/build-preview.mjs:
//   NODE_PATH=/opt/node22/lib/node_modules node tests/preview-browser.mjs      (CI installs Playwright and Chromium itself)
// Serves dist-preview/ at /preview/ on a phone-sized page, plays SCORM 1.2 and 2004 packages through the stand-in LMS (report,
// leave, resume), plays course and lesson .h5p files with the H5P player (answer, xAPI report, leave and come back), opens the
// visitor's own files, and fails on console errors, CSP violations or any request to another host. Writes screenshots to preview-shots/.
import http from "node:http";
import { readFileSync, existsSync, statSync, mkdirSync, readdirSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const dir = join(process.cwd(), "dist-preview"), shots = join(process.cwd(), "preview-shots");
if (!existsSync(join(dir, "catalog.json"))) { console.error("run node tools/build-preview.mjs first"); process.exit(2); }
mkdirSync(shots, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff": "font/woff", ".woff2": "font/woff2",
  ".ttf": "font/ttf", ".eot": "application/vnd.ms-fontobject", ".gif": "image/gif", ".png": "image/png", ".zip": "application/zip", ".h5p": "application/zip" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  if (!u.startsWith("/preview/")) { res.writeHead(u === "/" ? 200 : 404, { "content-type": "text/html" }); return res.end("<!doctype html><title>app</title>"); }
  let p = join(dir, u.slice("/preview/".length));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
  if (!p.startsWith(dir) || !existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" }); res.end(readFileSync(p));
}).listen(0);
const origin = `http://127.0.0.1:${server.address().port}`, base = origin + "/preview/";
const cat = JSON.parse(readFileSync(join(dir, "catalog.json"), "utf8"));

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices["Pixel 7"] });
const problems = [], outside = [];
ctx.on("request", r => { const u = r.url(); if (!u.startsWith(origin) && !/^(data|blob|about):/.test(u)) outside.push(u); });
const page = await ctx.newPage();
page.on("console", m => { if (m.type() === "error" || /Content Security Policy/.test(m.text())) problems.push(m.text()); });
page.on("pageerror", e => problems.push(String(e)));
page.on("dialog", d => d.accept());
const shot = name => page.screenshot({ path: join(shots, name + ".png"), fullPage: true });
async function until(fn, what, ms = 8000) {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { last = await fn(); if (last) return last; } catch (e) { last = e; } await page.waitForTimeout(100); }
  assert.fail(`timed out waiting for ${what}${last ? ": " + String(last).slice(0, 300) : ""}`);
}
const report = () => page.textContent("#report");
const frame = () => page.frames().find(f => f.url().includes("/run/"));

// 1. The list
await page.goto(base);
await page.waitForSelector("#scorm-list li");
assert.equal(await page.locator("#scorm-list li").count(), 1 + new Set(cat.scorm.map(p => p.track).filter(Boolean)).size);
assert.equal(await page.locator("#h5p-courses li").count(), cat.h5p.courses.length);
assert.equal(await page.locator("#h5p-lessons li").count(), cat.h5p.lessons.length);
await until(async () => page.evaluate(() => !!navigator.serviceWorker.controller), "the service worker to control the page");
await shot("1-list");

// 2. SCORM: launch, learn, leave, resume
async function playScorm(rowIndex, version, tag) {
  await page.goto(base);
  await page.locator("#scorm-list li").nth(rowIndex).locator(`a:has-text("SCORM ${version}")`).click();
  await page.waitForURL(/scorm\.html/);
  await until(async () => frame() && (await frame().locator("#chip").count()), "the app to start in the frame");
  await until(async () => /Running/.test(await report()) && new RegExp(`SCORM ${version}`).test(await report()), "the report to show a running session");
  assert.match(await report(), /entry ab-initio/);
  assert.equal(await page.isVisible("#resume"), false, "Resume shows only after leaving");
  await frame().evaluate(() => { location.hash = "#/item/change-control"; });
  await frame().click("text=I've got it");
  await until(async () => /([\d,]+) characters/.test(await report()), "saved progress in the report");
  await until(async () => /incomplete/.test(await report()), "the status incomplete");
  await shot(`2-${tag}-running`);
  await page.click("#leave");
  await until(async () => /Finished/.test(await report()), "the package to finish when it closes");
  assert.match(await report(), /suspend/);
  await shot(`3-${tag}-left`);
  await page.click("#resume");
  await until(async () => /entry resume/.test(await report()), "a resumed session");
  await until(async () => frame() && /10 XP/.test(await frame().textContent("#chip")), "the XP to come back in the app");
  const s = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("seqa-preview:scorm")));
  assert.ok(s.length >= 1);
  await shot(`4-${tag}-resumed`);
  const errs = (await report()).match(/with errors/);
  return errs;
}
await playScorm(0, "1.2", "scorm12-academy");
await playScorm(1, "2004", "scorm2004-course");

// 3. H5P: a whole course, answer a question, see the report, leave and come back
async function openH5p(sel) {
  await page.goto(base);
  if (sel.includes("lessons")) await page.click("summary:has-text('Lessons')");
  await page.locator(sel).first().click();
  await page.waitForURL(/h5p\.html/);
  await until(async () => (await page.locator("#h5p-box .h5p-multichoice").count()) > 0 || /could not/.test(await page.textContent("#status")), "the H5P content to render");
  assert.doesNotMatch(await page.textContent("#status"), /could not/);
}
await openH5p("#h5p-courses a");
const q = page.locator("#h5p-box .h5p-multichoice").first();
await q.locator(".h5p-answer").first().click();
await q.locator(".h5p-question-check-answer").click();
await until(async () => /Questions answered\s*1 of \d+/.test(await report()), "the report to count the answer");
assert.match(await page.textContent("#summary"), /Answered 1 of \d+, score/);
await shot("5-h5p-course-answered");
await page.click("#reload");
await page.waitForSelector("#h5p-box .h5p-multichoice");
await until(async () => (await page.locator("#h5p-box .h5p-multichoice").first().locator(".h5p-answer[aria-checked='true']").count()) === 1,
  "the answer to come back after leaving", 8000).catch(async e => {
  console.error("saved state:", (await page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith("seqa-preview:h5p")).map(([k, v]) => k + " = " + v.slice(0, 300)))));
  console.error("first question:", (await page.locator("#h5p-box .h5p-multichoice").first().innerHTML()).slice(0, 1500));
  throw e;
});
await shot("6-h5p-course-resumed");

// 3b. The look: the default template's platform CSS is on, can be switched off, and another template can be picked or loaded
const lookVar = () => page.evaluate(() => getComputedStyle(document.querySelector("#h5p-box .h5p-content")).getPropertyValue("--h5p-theme-main-cta-base").trim());
const brandBg = () => page.evaluate(() => getComputedStyle(document.querySelector("#h5p-box .seqa-brand")).backgroundColor);
await until(async () => (await lookVar()) === "#0c3b6e", "the default look's theme variables on the content");
assert.equal(await brandBg(), "rgb(12, 59, 110)");
assert.match(await page.textContent("#look-line"), /Look: SE Quest Academy/);
await page.uncheck("#look-on");
await until(async () => (await brandBg()) === "rgba(0, 0, 0, 0)", "the banner bar to go with the platform CSS off");
assert.match(await page.locator("#h5p-box .seqa-brand span").first().evaluate(e => getComputedStyle(e).color), /rgb\(12, 59, 110\)/, "the file's own color stays");
await shot("6b-h5p-without-platform-css");
await page.goto(base + "#look");
await until(async () => (await page.locator("#look-pick option").count()) >= 2, "the site's templates in the Look list");
assert.equal(await page.locator("#look-pick option").count(), cat.looks.length);
await page.selectOption("#look-pick", cat.looks.find(l => l.file !== "look/se-quest-academy.json").file);
await until(async () => /Harbor Green/.test(await page.textContent("#look-now")), "the example look to be chosen");
const [download] = await Promise.all([page.waitForEvent("download"), page.click("#look-css")]);
assert.equal(download.suggestedFilename(), "h5p-custom.css");
assert.match(readFileSync(await download.path(), "utf8"), /--h5p-theme-main-cta-base: #0b5d4f;/);
await page.setInputFiles("#look-file", { name: "broken.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ colors: { accent: "red" } })) });
await until(async () => /was not used/.test(await page.textContent("#look-msg")) && /6-digit hex/.test(await page.textContent("#look-msg")), "a bad template to be refused with the reason");
await page.setInputFiles("#look-file", { name: "mine.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ name: "Mine", colors: { accent: "#5a2d82" } })) });
await until(async () => /Mine/.test(await page.textContent("#look-now")), "a template of your own to be used");
await shot("6c-look-section");
await openH5p("#h5p-courses a");
await until(async () => (await lookVar()) === "#5a2d82", "your template's theme variables on the content");
assert.equal(await brandBg(), "rgb(90, 45, 130)");
assert.match(await page.textContent("#look-line"), /Mine \(your template\)/);
await shot("6d-h5p-your-look");
await page.goto(base + "#look");
await page.click("#look-reset");
await until(async () => /SE Quest Academy/.test(await page.textContent("#look-now")), "the default look to come back");

// 4. A lesson .h5p, and the visitor's own files
await openH5p("#h5p-lessons a");
await shot("7-h5p-lesson");
await page.goto(base);
const lesson = join(dir, "packages", cat.h5p.lessons[0].file), pkg = join(dir, "packages", cat.scorm.find(p => p.version === "1.2" && p.track).file);
await page.setInputFiles("#pick", lesson);
await until(async () => /Ready/.test(await page.textContent("#pick-msg")), "the .h5p to be accepted");
await page.setInputFiles("#pick", pkg);
await until(async () => /Ready/.test(await page.textContent("#pick-msg")), "the SCORM zip to be accepted");
await page.setInputFiles("#pick", { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
await until(async () => /not a ZIP/.test(await page.textContent("#pick-msg")), "a plain file to be refused");
assert.equal(await page.locator("#uploads li").count(), 2);
await page.locator("#uploads li", { hasText: "H5P" }).locator("a").click();
await until(async () => (await page.locator("#h5p-box .h5p-multichoice, #h5p-box .h5p-advanced-text").count()) > 0, "the visitor's .h5p to render");
await page.goto(base);
await page.locator("#uploads li", { hasText: "SCORM" }).locator("a").click();
await until(async () => /Running/.test(await report()), "the visitor's SCORM package to run");
await page.goto(base);
await page.locator("#uploads li").first().locator("button").click();
await until(async () => (await page.locator("#uploads li").count()) === 1, "Remove to take the file off the list");

await browser.close(); server.close();
assert.deepEqual(outside, [], "requests to other hosts");
assert.deepEqual(problems, [], "console errors or CSP violations");
console.log(`preview browser test passed (${readdirSync(shots).length} screenshots in preview-shots/)`);
