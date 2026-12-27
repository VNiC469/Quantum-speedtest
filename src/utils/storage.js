const STORAGE_KEY = 'quantum_speedtest_history_v1';
const LEGACY_KEY = 'velox_speedtest_history_v1';
const MAX_ENTRIES = 10;

export function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

export function saveHistoryEntry(entry) {
  const current = loadHistory();
  const next = [entry, ...current].slice(0, MAX_ENTRIES);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}

export function clearHistoryStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
  return [];
}
