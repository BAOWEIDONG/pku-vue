import { assetUrl } from "./assets";

const DEFAULT_AVATARS = {
  female: "assets/avatars/doctor-female.svg",
  femaleSenior: "assets/avatars/doctor-female-senior.svg",
  male: "assets/avatars/doctor-male.svg",
  maleSenior: "assets/avatars/doctor-male-senior.svg",
  neutral: "assets/avatars/doctor-neutral.svg"
};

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
