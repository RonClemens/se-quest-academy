// Storage adapters share one shape: { load(): string|null, save(str): boolean, report?(summary) }.
export function createMemoryStorage(initial = null) {
  let value = initial;
  return { kind: "memory", load: () => value, save: s => { value = s; return true; } };
}

export function createBrowserStorage(ls, key = "seqa-progress-v1") {
  return {
    kind: "browser",
    load() { try { return ls.getItem(key); } catch { return null; } },
    save(s) { try { ls.setItem(key, s); return true; } catch { return false; } }
  };
}
