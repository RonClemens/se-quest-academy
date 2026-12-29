import { test } from "node:test";
import assert from "node:assert/strict";
import { loadBundle } from "../tools/build.mjs";
import { splitDids, didUrl, cdrlTable } from "../engine/index.js";

const b = loadBundle(), { dids } = b.cdrls;
test("every DID number in the content has an official record to open", () => {
  const { dids: _, ...cdrls } = b.cdrls, found = new Set(JSON.stringify({ ...b, cdrls }).match(/DI-[A-Z]{4}-\d{5}[A-Z]?/g));
  assert.ok(found.size > 100);
  assert.deepEqual([...found].filter(d => !didUrl(d, dids)), [], "add these to records in reference/cdrl/did-catalog.json");
});
test("splitting text keeps every character, with or without a revision letter", () => {
  const s = "See DI-SESS-81248 and DI-SESS-81248B, then DI-XXXX-99999.", parts = splitDids(s, dids);
  assert.equal(parts.map(p => p.text).join(""), s);
  const links = parts.filter(p => p.href); assert.deepEqual(links.map(p => p.text), ["DI-SESS-81248", "DI-SESS-81248B"]); assert.equal(links[0].href, links[1].href);
  assert.match(links[0].href, /^https:\/\/quicksearch\.dla\.mil\/.*ident_number=205309$/);
  assert.match(splitDids("DI-SESS-81901", dids)[0].title, /Cancelled/); assert.match(splitDids("DI-CMAN-81248", dids)[0].title, /Now DI-SESS-81248B/);
});
test("the spreadsheet gives the page for each DID", () => {
  const [head, ...rows] = cdrlTable(b.cdrls), did = head.indexOf("DID"), page = head.indexOf("DID page");
  for (const r of rows) assert.equal(r[did] === "No DID", r[page] === "", r[did]);
});
