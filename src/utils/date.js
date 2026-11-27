export function startOfDay(value = new Date()) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function isoDate(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(value, amount) {
  const date = new Date(value);
  date.setDate(date.getDate() + Number(amount || 0));
  return date;
}

export function currentMonth() {
  return new Date().getMonth() + 1;
}

export function yearForMonth(month, reference = new Date()) {
  const value = Number(month);
  const current = reference.getMonth() + 1;
  return Number(month) < current
    ? reference.getFullYear() + 1
    : reference.getFullYear();
}

export function daysBetween(from, to) {
  return Math.ceil((startOfDay(to) - startOfDay(from)) / 86400000);
}

export function formatDateZh(value, withWeek = true) {
  if (!value) return "";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  const week = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][
    date.getDay()
  ];
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日${
    withWeek ? ` ${week}` : ""
  }`;
}

export function formatShortDate(value) {
  if (!value) return "";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")} ${String(
    date.getHours()
  ).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function monthDates(month, year = yearForMonth(month)) {
  const dates = [];
  const cursor = new Date(year, Number(month) - 1, 1);
  while (cursor.getMonth() === Number(month) - 1) {
    dates.push(isoDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

export function monthLabel(month) {
  const season = {
    1: "寒冬养生",
    2: "乍暖还寒",
    3: "春生养肝",
    4: "代谢焕新",
    5: "初夏养心",
    6: "仲夏祛湿",
    7: "三伏防暑",
    8: "养肺润燥",
    9: "秋燥养肺",
    10: "深秋润燥",
    11: "防寒护心",
    12: "隆冬闭藏"
  };
  return `${month}月 · ${season[month] || "时令健康"}`;
}

export function uid(prefix = "ID") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
