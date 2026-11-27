import { STORAGE_KEYS } from "@/constants";
import { readStorage, writeStorage } from "@/repositories/storage";
import { buildSeedState } from "./seed";

let cachedSeed = null;

export function ensureSeedData() {
  const version = readStorage(STORAGE_KEYS.seedVersion, "");
  if (version) return;
  if (!cachedSeed) cachedSeed = buildSeedState();
  Object.entries(cachedSeed).forEach(([key, value]) => {
    if (key === "chinaCities" || key === "seedVersion" || key === "stats") return;
    if (!(key in STORAGE_KEYS)) return;
    const storageKey = STORAGE_KEYS[key];
    if (!storageKey) return;
    writeStorage(storageKey, value);
  });
  writeStorage(STORAGE_KEYS.seedVersion, cachedSeed.seedVersion);
}

export function getChinaCities() {
  if (!cachedSeed) cachedSeed = buildSeedState();
  return cachedSeed.chinaCities;
}
