// Splits a lesson into short cards. Pure functions.
import { parseBlocks } from "./markdown.js";

export const CARD_WORDS = 75;   // a new card starts when the next block would pass this
const count = s => s.split(/\s+/).filter(Boolean).length;
export const wordsOf = b => b.rows ? count([b.head, ...b.rows].flat().join(" ")) : b.items ? count(b.items.join(" ")) : count(b.text);

/**
 * Cards of { blocks }, in reading order. Every heading starts a card. A long section goes on over more cards, and each one
 * repeats the heading. A line that leads into a list or a table always stays with it. No text is dropped or changed.
 */
export function lessonCards(body) {
  const cards = [];
  let card = null, head = null, words = 0;
  const start = () => { card = { blocks: head ? [head] : [] }; cards.push(card); words = 0; };
  const all = parseBlocks(body ?? "");
  for (let i = 0; i < all.length; i++) {
    const b = all[i];
    if (b.type === "h") { head = b; start(); continue; }
    const lead = b.type === "p" && all[i + 1] && ["ul", "ol", "table"].includes(all[i + 1].type), group = lead ? [b, all[++i]] : [b];
    const n = group.reduce((a, x) => a + wordsOf(x), 0);
    if (!card || (words && words + n > CARD_WORDS)) start();
    card.blocks.push(...group); words += n;
  }
  return cards;
}
