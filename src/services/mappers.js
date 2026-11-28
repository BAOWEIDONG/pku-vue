/**
 * 后端返回数据归一化工具。
 *
 * 目标：Java / Spring Boot 团队不需要为了贴合前端而改名、改分页结构。
 * 支持 Jackson 默认 camelCase 与 MyBatis-Plus / 数据库 snake_case，
 * 支持数组、`{ items }`、`{ records }`、`{ list }`、`{ content }`、
 * `{ data: [...] }` 以及 `{ code, message, data }` 统一包装。
 */

function camelizeKey(key) {
  return String(key).replace(/_([a-z0-9])/g, (_, char) => char.toUpperCase());
}

export function camelize(value) {
  if (Array.isArray(value)) return value.map(camelize);
  if (value instanceof Date || value == null || typeof value !== "object") {
    return value;
  }
  if (
    typeof window !== "undefined" &&
    (value instanceof Blob || value instanceof File || value instanceof FormData)
  ) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      camelizeKey(key),
      camelize(item)
    ])
  );
}

/**
 * 去掉统一响应包装，返回业务数据。
 * 仅当响应同时具备 code / data 时才认为它是包装体，
 * 避免把业务对象里的 data 字段误当成外壳。
 */
export function unwrap(payload) {
  if (payload == null) return null;
  if (Array.isArray(payload)) return payload;
  if (typeof payload !== "object") return payload;
  const wrapped =
    Object.prototype.hasOwnProperty.call(payload, "data") &&
    (Object.prototype.hasOwnProperty.call(payload, "code") ||
      Object.prototype.hasOwnProperty.call(payload, "success"));
  return wrapped ? payload.data : payload;
}

const PAGE_KEYS = ["items", "records", "list", "content", "rows", "results"];

export function listOf(payload) {
  const data = unwrap(payload);
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  for (const key of PAGE_KEYS) {
    if (Array.isArray(data[key])) return data[key];
  }
  return [];
}

export function totalOf(payload) {
  const data = unwrap(payload) || {};
  const total = data.total ?? data.totalElements ?? data.count;
  const parsed = Number(total);
  return Number.isFinite(parsed) ? parsed : listOf(payload).length;
}

/**
 * 分页查询统一返回 { items, total }。
 * 前端列表只关心 items，后续接入无限滚动时可直接使用 total。
 */
export function pageOf(payload) {
  const items = camelize(listOf(payload));
  return { items, total: totalOf(payload) };
}
