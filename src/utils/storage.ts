// Safe localStorage wrapper supporting headless Node tests via MinimalStorage injection

export interface MinimalStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Resolves an injected storage or browser window.localStorage when available. */
export function resolveBrowserStorage(custom?: MinimalStorage): MinimalStorage | null {
  if (custom) return custom;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

/** Safely reads and JSON-parses a storage key, returning null on missing or malformed JSON. */
export function safeReadJson<T>(key: string, custom?: MinimalStorage): T | null {
  const target = resolveBrowserStorage(custom);
  if (!target) return null;
  try {
    const raw = target.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** Safely serializes and writes a JSON value to storage, returning true on success. */
export function safeWriteJson(key: string, value: unknown, custom?: MinimalStorage): boolean {
  const target = resolveBrowserStorage(custom);
  if (!target) return false;
  try {
    target.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
