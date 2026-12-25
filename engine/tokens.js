// Fills {{pdkm:Entity.field|generic fallback}} tokens from a private overlay.
// Public text always reads correctly without an overlay because the fallback is used.
const TOKEN = /\{\{pdkm:([A-Za-z0-9_.\-]+)(?:\|([^}]*))?\}\}/g;

export function resolveTokens(text, tokens = {}) {
  if (typeof text !== "string") return text;
  return text.replace(TOKEN, (_m, key, fallback) => {
    if (Object.prototype.hasOwnProperty.call(tokens, key)) return String(tokens[key]);
    return fallback !== undefined ? fallback : "[program-specific]";
  });
}

/** Token keys used in a string, with whether each has a fallback. Used by the content validator. */
export function findTokens(text) {
  const out = [];
  if (typeof text !== "string") return out;
  for (const m of text.matchAll(TOKEN)) out.push({ key: m[1], hasFallback: m[2] !== undefined });
  return out;
}
