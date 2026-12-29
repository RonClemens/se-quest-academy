#!/usr/bin/env node
// Writes the CDRL report as files to share: one web page and one spreadsheet. Same data and layout as #/documents/report in the app.
// Usage: node tools/cdrl-report.mjs   ->  dist-report/index.html and dist-report/cdrl-maturity-report.csv
import { mkdirSync, writeFileSync, readFileSync, cpSync, rmSync } from "node:fs";
import { buildCdrls } from "./cdrl.mjs";
import { cdrlCsv } from "../engine/cdrl.js";
import { splitDids } from "../engine/dids.js";

const root = new URL("../", import.meta.url), out = new URL("dist-report/", root), cdrls = buildCdrls();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/** Writes text where the app builds page elements. */
const el = (tag, attrs, ...kids) => ({ html: `<${tag}${Object.entries(attrs ?? {}).filter(([, v]) => v != null && v !== false).map(([k, v]) => ` ${k}="${esc(v)}"`).join("")}>${str(kids)}</${tag}>` });
const str = k => k == null ? "" : Array.isArray(k) ? k.map(str).join("") : k.html ?? splitDids(k, cdrls.dids).map(p => p.href ? `<a href="${esc(p.href)}" title="${esc(p.title)}" target="_blank" rel="noopener noreferrer">${esc(p.text)}</a>` : esc(p.text)).join("");

// app/documents.js imports ./engine/, the layout of a built app, so load it from one
const tmp = new URL("dist-report/.app/", root); rmSync(out, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
cpSync(new URL("engine", root), new URL("engine", tmp), { recursive: true }); cpSync(new URL("app/documents.js", root), new URL("documents.js", tmp));
writeFileSync(new URL("package.json", tmp), '{"type":"module"}');
const { createDocuments } = await import(new URL("documents.js", tmp)); rmSync(tmp, { recursive: true });

const css = readFileSync(new URL("tools/cdrl-report.css", root), "utf8");
writeFileSync(new URL("index.html", out), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CDRL maturity report</title>
<meta name="claude:search" content="A report of contract documents (CDRLs) and their Data Item Descriptions (DIDs), with how finished each one must be to start and to finish each technical review from SRR to PCA. A reader looks up a review or a document in the tables.">
<style>${css}</style></head><body><header><h1>Contract documents and when they are due</h1><p>What each document needs to be when a review starts and when it ends, with the DID for each. Checked ${esc(cdrls.checkedOn)}. Draft, not yet reviewed by a subject expert.</p></header>
<main class="report">${str(createDocuments({ el, cdrls }).reportBody())}</main></body></html>
`);
writeFileSync(new URL("cdrl-maturity-report.csv", out), "\ufeff" + cdrlCsv(cdrls));
console.log("wrote dist-report/index.html and dist-report/cdrl-maturity-report.csv");
