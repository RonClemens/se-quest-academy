// Turns every DID number in the page's text into a link to its official record. Used by the app and by the review panel.
import { splitDids } from "./engine/index.js";
const CONTROL = new Set(["a", "button", "label", "summary", "option", "textarea", "title"]);   // a link inside one of these would fight with it

export function createDidLinks(dids) {
  /** Text as page nodes. */
  const nodes = text => splitDids(text, dids).map(p => {
    if (!p.href) return document.createTextNode(p.text);
    const a = document.createElement("a"); a.className = "did-open"; a.href = p.href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.title = p.title; a.textContent = p.text;
    return a;
  });
  /** Call when an element is complete: a control keeps the number as plain text. */
  const settle = e => { if (CONTROL.has(e.localName)) for (const a of e.querySelectorAll("a.did-open")) a.replaceWith(a.textContent); return e; };
  return { nodes: (tag, text) => CONTROL.has(tag) ? [document.createTextNode(text)] : nodes(text), settle };
}
