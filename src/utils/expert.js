import { assetUrl } from "./assets";
import { TIERS } from "@/constants";

const DEFAULT_AVATARS = {
  female: "assets/avatars/doctor-female.svg",
  femaleSenior: "assets/avatars/doctor-female-senior.svg",
  male: "assets/avatars/doctor-male.svg",
  maleSenior: "assets/avatars/doctor-male-senior.svg",
  neutral: "assets/avatars/doctor-neutral.svg"
};

function tierRule(tier) {
  return TIERS[tier] || TIERS.specialist;
}

function integerValue(value) {
  if (value === "" || value == null) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : null;
}

export function expertLeadDays(expert = {}) {
  const fallback = tierRule(expert?.tier).leadDays;
  const value = integerValue(expert?.leadDays);
  return value == null ? fallback : Math.max(fallback, value);
}

export function expertCancelDays(expert = {}) {
  const fallback = tierRule(expert?.tier).cancelDays;
  const value = integerValue(expert?.cancelDays);
  return value == null ? fallback : Math.max(fallback, value);
}

export function withExpertDayPolicy(expert = {}) {
  const leadDays = expertLeadDays(expert);
  return {
    ...expert,
    leadDays,
    cancelDays: Math.min(leadDays, expertCancelDays(expert))
  };
}

export function appointmentCancelDays(appointment = {}, expert = null) {
  const snapshot = integerValue(appointment?.cancelDays);
  if (snapshot != null && snapshot >= 0) return snapshot;
  return expertCancelDays(
    expert || { tier: appointment?.tier || "specialist" }
  );
}

/**
 * 专家两个提前期都按整天填写。
 * - 不得低于梯队最低预约/取消要求；
 * - 取消提前期不能大于预约提前期，避免刚提交预约就进入不可取消窗口。
 */
export function validateExpertDaySettings(tier, leadDays, cancelDays) {
  const meta = tierRule(tier);
  const lead = integerValue(leadDays);
  const cancel = integerValue(cancelDays);
  if (lead == null || lead < meta.leadDays) {
    return `${meta.short}医生预约提前期不得少于 ${meta.leadDays} 天，且必须为整数。`;
  }
  if (cancel == null || cancel < meta.cancelDays) {
    return `${meta.short}医生取消提前期不得少于 ${meta.cancelDays} 天，且必须为整数。`;
  }
  if (cancel > lead) {
    return "取消提前期不能大于预约提前期。";
  }
  return "";
}

export function expertAvatarUrl(expert) {
  if (!expert) return assetUrl(DEFAULT_AVATARS.neutral);
  if (expert.photoCard) return assetUrl(expert.photoCard);
  if (expert.photo) return assetUrl(expert.photo);
  if (expert.gender === "female") {
    return assetUrl(
      expert.senior ? DEFAULT_AVATARS.femaleSenior : DEFAULT_AVATARS.female
    );
  }
  if (expert.gender === "male") {
    return assetUrl(
      expert.senior ? DEFAULT_AVATARS.maleSenior : DEFAULT_AVATARS.male
    );
  }
  return assetUrl(DEFAULT_AVATARS.neutral);
}

/**
 * 列表/卡片用的小图。原图用于详情弹层，列表统一走 260px 缩略图，
 * 避免一次加载几十张 100–340KB 的大图。
 */
export function expertThumbUrl(expert) {
  if (!expert) return assetUrl(DEFAULT_AVATARS.neutral);
  if (expert.photoCard) return assetUrl(expert.photoCard);
  const photo = String(expert.photo || "");
  const matched = photo.match(/assets\/doctors\/([^/]+)\.(?:webp|jpe?g|png)$/i);
  if (matched) return assetUrl(`assets/doctors/thumbs/${matched[1]}.jpg`);
  if (expert.photo) return assetUrl(expert.photo);
  return expertAvatarUrl(expert);
}

export function expertDetailPhotoUrl(expert) {
  const detail = String(expert?.photoDetail || "");
  const matched = detail.match(
    /assets\/doctors\/details\/([^/]+)\.(?:webp|jpe?g|png)$/i
  );
  if (matched) return assetUrl(`assets/doctors/details-sm/${matched[1]}.jpg`);
  if (detail) return assetUrl(detail);
  return expertAvatarUrl(expert);
}

export function formatMonthDay(value) {
  const text = String(value || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return "--.--";
  return `${text.slice(5, 7)}.${text.slice(8, 10)}`;
}

export function serviceShortLabel(service) {
  return service;
}

export function expertSpecialty(expert) {
  const text = String(expert?.specialty || expert?.intro || "以院方最终确认的专家资料为准。")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > 180 ? `${text.slice(0, 180)}…` : text;
}
