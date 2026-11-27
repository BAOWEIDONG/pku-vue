import { STORAGE_KEYS, STORAGE_PREFIX } from "@/constants";

const PREFIX = STORAGE_PREFIX;

function keyOf(key) {
  return `${PREFIX}${key}`;
}

export function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(keyOf(key));
    if (raw === null) return structuredClone(fallback);
    return JSON.parse(raw);
  } catch {
    return structuredClone(fallback);
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(keyOf(key), JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn("localStorage write failed", error);
    return false;
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(keyOf(key));
  } catch {
    // Ignore storage restrictions in private browsing.
  }
}

export function clearAppStorage() {
  Object.keys(window.localStorage)
    .filter((key) => key.startsWith(PREFIX))
    .forEach((key) => window.localStorage.removeItem(key));
}

export function exportAppData() {
  return Object.fromEntries(
    Object.values(STORAGE_KEYS).map((key) => [key, readStorage(key, null)])
  );
}
