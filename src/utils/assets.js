export function assetUrl(path) {
  const value = String(path || "").trim();
  if (!value) return "";
  if (/^(https?:|data:|blob:)/.test(value)) return value;
  const clean = value.replace(/^\.?\//, "");
  return `${import.meta.env.BASE_URL}${clean}`;
}

export function logoUrl() {
  return assetUrl("assets/logo.svg");
}

export function heroUrl() {
  return assetUrl("assets/hero-campus-960.jpg");
}

export function heroSmallUrl() {
  return assetUrl("assets/hero-campus-480.jpg");
}

export function heroMobileUrl() {
  return assetUrl("assets/hero-campus-640.jpg");
}
