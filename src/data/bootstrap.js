import {
  DEFAULT_ADMIN_ACCOUNTS,
  LEGACY_POSTER_TITLES,
  STORAGE_KEYS
} from "@/constants";
import { readStorage, writeStorage } from "@/repositories/storage";
import { buildSeedState } from "./seed";

let cachedSeed = null;
const DEMO_DEFAULTS_VERSION = "2026.11.28-v2";
const ROLE_DEFAULTS_VERSION = "2026.11.30-v1";

function seedState() {
  if (!cachedSeed) cachedSeed = buildSeedState();
  return cachedSeed;
}

export function ensureSeedData() {
  const version = readStorage(STORAGE_KEYS.seedVersion, "");
  if (version) return;
  const seed = seedState();
  Object.entries(seed).forEach(([key, value]) => {
    if (key === "chinaCities" || key === "seedVersion" || key === "stats") return;
    if (!(key in STORAGE_KEYS)) return;
    const storageKey = STORAGE_KEYS[key];
    if (!storageKey) return;
    writeStorage(storageKey, value);
  });
  writeStorage(STORAGE_KEYS.seedVersion, seed.seedVersion);
}

function uniqueById(items = []) {
  const seen = new Set();
  return items.filter((item) => {
    const id = String(item?.id || "");
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function isLegacyPlanTemplate(item) {
  return (
    item?.name === "标准入企健康讲座" &&
    item?.fields?.activityTheme === "企业员工健康守护专题"
  );
}

function restorePlanTemplates(seedTemplates) {
  const current = readStorage(STORAGE_KEYS.planTemplates, []);
  let next = Array.isArray(current) ? [...current] : [];
  let changed = false;
  const legacyIndex = next.findIndex(
    (item) => item?.id === "tpl-standard" && isLegacyPlanTemplate(item)
  );
  if (legacyIndex >= 0) {
    const replacement = seedTemplates[0];
    next[legacyIndex] = {
      ...next[legacyIndex],
      ...replacement,
      id: next[legacyIndex].id,
      createdAt: next[legacyIndex].createdAt || replacement.createdAt,
      updatedAt: new Date().toISOString()
    };
    changed = true;
  }
  seedTemplates.forEach((template) => {
    const exists = next.some(
      (item) => item?.id === template.id || item?.name === template.name
    );
    if (exists) return;
    next.push({
      ...template,
      fields: { ...template.fields },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    changed = true;
  });
  if (!next.length) return;
  next = uniqueById(next);
  if (changed) writeStorage(STORAGE_KEYS.planTemplates, next);
}

function restoreOfficialPosters(seedPosters) {
  const current = readStorage(STORAGE_KEYS.posters, []);
  const list = Array.isArray(current) ? [...current] : [];
  let changed = false;
  seedPosters.forEach((poster) => {
    const index = list.findIndex((item) => item?.id === poster.id);
    if (index < 0) {
      list.push({ ...poster });
      changed = true;
      return;
    }
    const existing = list[index];
    const untouchedLegacyTitle =
      existing.title === LEGACY_POSTER_TITLES[poster.id];
    if (
      untouchedLegacyTitle &&
      (existing.ownerType === "system" || existing.source === "official")
    ) {
      list[index] = {
        ...existing,
        eyebrow: poster.eyebrow,
        title: poster.title,
        desc: poster.desc,
        tags: [...poster.tags],
        thumb: poster.thumb,
        updatedAt: new Date().toISOString()
      };
      changed = true;
    }
  });
  if (changed) writeStorage(STORAGE_KEYS.posters, list);
}

function restoreDemoDemands(seedDemands) {
  const current = readStorage(STORAGE_KEYS.demands, []);
  const list = Array.isArray(current) ? [...current] : [];
  const existing = new Set(list.map((item) => item?.id));
  const missing = seedDemands.filter(
    (item) => ["XQ-DEMO-01", "XQ-DEMO-02"].includes(item.id) && !existing.has(item.id)
  );
  if (missing.length) {
    writeStorage(STORAGE_KEYS.demands, [...missing, ...list]);
  }
}

/**
 * 旧演示数据迁移：只补齐已被误删的演示记录，不覆盖机构自己创建或修改过的
 * 业务数据。版本号保证用户主动删除的模版不会在每次打开时被重新加回。
 */
export function ensureDemoRecords() {
  ensureDefaultRoleAccounts();
  const applied = readStorage(STORAGE_KEYS.demoDefaultsVersion, "");
  if (applied === DEMO_DEFAULTS_VERSION) return;
  const seed = seedState();
  const current = readStorage(STORAGE_KEYS.appointments, []);
  if (Array.isArray(current)) {
    let codeChanged = false;
    const normalized = current.map((item) => {
      if (
        /^BD-DEMO-0\d$/.test(String(item?.id || "")) &&
        item?.code !== item.id
      ) {
        codeChanged = true;
        return { ...item, code: item.id };
      }
      return item;
    });
    if (codeChanged) {
      writeStorage(STORAGE_KEYS.appointments, normalized);
    }
    const existing = new Set(current.map((item) => item.id));
    const missing = seed.appointments.filter(
      (item) =>
        ["BD-DEMO-03", "BD-DEMO-04"].includes(item.id) &&
        !existing.has(item.id)
    );
    if (missing.length) {
      writeStorage(STORAGE_KEYS.appointments, [...missing, ...current]);
    }
  }
  restoreDemoDemands(seed.demands);
  restorePlanTemplates(seed.planTemplates);
  restoreOfficialPosters(seed.posters);
  writeStorage(STORAGE_KEYS.demoDefaultsVersion, DEMO_DEFAULTS_VERSION);
  writeStorage(STORAGE_KEYS.demoRecords, true);
}

function ensureDefaultRoleAccounts() {
  const applied = readStorage(STORAGE_KEYS.roleDefaultsVersion, "");
  if (applied === ROLE_DEFAULTS_VERSION) return;
  const accounts = readStorage(STORAGE_KEYS.adminAccounts, []);
  const list = Array.isArray(accounts) ? [...accounts] : [];
  if (!list.some((item) => item?.role === "viewer")) {
    const viewer = DEFAULT_ADMIN_ACCOUNTS.find(
      (item) => item.role === "viewer"
    );
    if (viewer) list.push({ ...viewer });
  }
  writeStorage(STORAGE_KEYS.adminAccounts, list);
  writeStorage(STORAGE_KEYS.roleDefaultsVersion, ROLE_DEFAULTS_VERSION);
}

export function getChinaCities() {
  if (!cachedSeed) cachedSeed = buildSeedState();
  return cachedSeed.chinaCities;
}
