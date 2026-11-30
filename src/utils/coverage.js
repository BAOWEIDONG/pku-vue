import { TIERS } from "@/constants";
import chinaCitiesRaw from "@/data/china-cities.json";

function normalize(value) {
  return String(value || "")
    .replace(/[（(]\s*全省\s*[）)]/g, "")
    .replace(/全省/g, "")
    .replace(/[省市区县]/g, "")
    .trim();
}

function regionKey(value) {
  return String(value || "")
    .replace(/\s+/g, "")
    .replace(
      /(壮族自治区|回族自治区|维吾尔自治区|特别行政区|自治区|省|市|地区|盟)$/g,
      ""
    )
    .trim();
}

const provinceOptions = Object.keys(chinaCitiesRaw);
const provinceIndex = provinceOptions.map((name) => ({
  name,
  key: regionKey(name)
}));

const cityIndex = new Map(
  Object.entries(chinaCitiesRaw).flatMap(([province, cities]) =>
    (cities || []).map((city) => [
      `${province}::${regionKey(city)}`,
      city
    ])
  )
);

const cityNameIndex = new Map();
Object.values(chinaCitiesRaw).forEach((cities) => {
  (cities || []).forEach((city) => {
    const key = regionKey(city);
    if (!cityNameIndex.has(key)) cityNameIndex.set(key, city);
  });
});

export function provinceName(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (chinaCitiesRaw[text]) return text;
  const key = regionKey(text);
  const matched = provinceIndex.find((item) => item.key === key);
  return matched?.name || text;
}

export function cityName(value, province) {
  const text = String(value || "").trim();
  if (!text) return "";
  const provinceKey = province ? provinceName(province) : "";
  const provinceCities = provinceKey ? chinaCitiesRaw[provinceKey] : null;
  if (provinceCities?.includes(text)) return text;
  if (provinceCities) {
    const matched = cityIndex.get(`${provinceKey}::${regionKey(text)}`);
    if (matched) return matched;
  }
  const fallback = cityNameIndex.get(regionKey(text));
  return fallback || text;
}

export function coverageMatches(label, province, city) {
  const raw = String(label || "全国").trim();
  const text = raw.replace(/[（(]\s*全省\s*[）)]/g, "").trim();
  const p = normalize(province);
  const c = normalize(city);
  if (!text || text === "全国" || text.includes("全国")) return true;
  if (text === "全省") return true;
  if (text === "北京/京外" || text.includes("京外")) return true;
  if (text === "山东省内、省外") return true;
  if (text === "山东省内") return p === "山东";
  if (text === "山东省外") return p !== "山东" && Boolean(p);
  if (text === "山东省") return p === "山东";
  if (text === "北京") return p === "北京";
  if (text === "天津") return p === "天津";
  if (text === "湖南") return p === "湖南";
  if (text === "山西") return p === "山西";
  if (text === "深圳") return c === "深圳";
  const segments = text.split(/[、,，/]/).map(normalize).filter(Boolean);
  return segments.some(
    (segment) =>
      Boolean(segment) &&
      ((Boolean(p) && p.includes(segment)) ||
        (Boolean(p) && segment.includes(p)) ||
        (Boolean(c) && c.includes(segment)) ||
        (Boolean(c) && segment.includes(c)))
  );
}

export function expertCoversCity(expert, province, city) {
  const cities = Array.isArray(expert?.coverageCities)
    ? expert.coverageCities
    : [expert?.coverage || "全国"];
  return cities.some((label) => coverageMatches(label, province, city));
}

export function tierMeta(tier) {
  return TIERS[tier] || TIERS.specialist;
}

export function servicesOf(expert) {
  return Array.isArray(expert?.services) ? expert.services : [];
}

export function supportsService(expert, service) {
  if (!service || service === "all") return true;
  return servicesOf(expert).includes(service);
}

export function distanceKm(a, b) {
  if (!a?.lat || !a?.lng || !b?.lat || !b?.lng) return null;
  const toRad = (value) => (Number(value) * Math.PI) / 180;
  const earth = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return earth * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

/**
 * 全国与省市范围互斥：全国代表不限城市，不能同时保留具体省市。
 * 历史数据可能存在混合值，进入配置和保存时统一收敛。
 */
export function normalizeExclusiveCoverage(value) {
  const labels = unique(
    (Array.isArray(value) ? value : normalizeCoverageCities(value))
      .map((item) => String(item || "").trim())
      .filter(Boolean)
  );
  return labels.includes("全国") ? ["全国"] : labels;
}

export function addExclusiveCoverage(value, label) {
  const nextLabel = String(label || "").trim();
  if (!nextLabel) return normalizeExclusiveCoverage(value);
  if (nextLabel === "全国") return ["全国"];
  return unique([
    ...(Array.isArray(value) ? value : normalizeCoverageCities(value)).filter(
      (item) => item !== "全国"
    ),
    nextLabel
  ]);
}

export function isNationwideCoverage(value) {
  return (Array.isArray(value) ? value : normalizeCoverageCities(value)).includes(
    "全国"
  );
}

export function normalizeCoverageCities(value) {
  if (Array.isArray(value)) return unique(value.filter(Boolean));
  if (!value) return [];
  return value
    .split(/[、,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}
