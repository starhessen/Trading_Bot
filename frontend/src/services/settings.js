const STORAGE_KEY = "trading_bot_settings_v1";

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

export function saveSettings(partial) {
  try {
    const existing = loadSettings() || {};
    const merged = { ...existing, ...partial };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    return merged;
  } catch (_) {
    // ignore write errors
    return null;
  }
}

export function clearSettings() {
  localStorage.removeItem(STORAGE_KEY);
}
