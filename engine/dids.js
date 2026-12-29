// Finds DID numbers in text, so every page can link them to their official record. Pure functions.
// dids: { base, records: { "DI-SESS-81248": { record, title, now?, cancelled? } } }, from reference/cdrl/did-catalog.json.
const DID = /(DI-[A-Z]{4}-\d{5}[A-Z]?)(?![A-Za-z0-9])/;
export const didKey = did => did.slice(0, 13);   // without the revision letter
/** The address of a DID's official record, or null when it is not known. */
export const didUrl = (did, dids) => { const r = did && dids?.records[didKey(did)]; return r ? dids.base + r.record : null; };
/** [{ text }, { text, href, title }]: the same text, cut where a DID can be a link. */
export function splitDids(text, dids) {
  return String(text).split(DID).filter(Boolean).map(s => {
    const href = DID.test(s) ? didUrl(s, dids) : null; if (!href) return { text: s };
    const r = dids.records[didKey(s)];
    return { text: s, href, title: `${r.title}${r.now ? `. Now ${r.now}` : ""}${r.cancelled ? ". Cancelled" : ""}. Opens the official page in a new tab` };
  });
}
