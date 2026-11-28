import { TIERS } from "@/constants";

function normalize(value) {
  return String(value || "")
    .replace(/[（(]\s*全省\s*[）)]/g, "")
    .replace(/全省/g, "")
    .replace(/[省市区县]/g, "")
    .trim();
}

export function provinceName(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (/^(北京|天津|上海|重庆)$/.test(text)) return `${text}市`;
  if (/(省|市|自治区|特别行政区)$/.test(text)) return text;
  return text;
}

export function cityName(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (/^(北京|天津|上海|重庆)$/.test(text)) return `${text}市`;
  return text;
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

export function normalizeCoverageCities(value) {
  if (Array.isArray(value)) return unique(value.filter(Boolean));
  if (!value) return [];
  return value
    .split(/[、,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}
