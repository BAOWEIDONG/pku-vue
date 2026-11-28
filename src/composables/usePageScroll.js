import {
  nextTick,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted
} from "vue";
import { useRoute } from "vue-router";

const PREFIX = "pku_vue_scroll_";
const WRITE_DELAY = 180;

let navigating = false;
let writeTimer = 0;
let pendingKey = "";
let pendingTop = 0;

function keyOf(key) {
  return `${PREFIX}${String(key || "")}`;
}

function currentScrollTop() {
  return (
    window.scrollY ||
    window.pageYOffset ||
    document.documentElement.scrollTop ||
    document.body.scrollTop ||
    0
  );
}

function currentRouteKey() {
  const hash = String(window.location.hash || "");
  const path = hash.startsWith("#") ? hash.slice(1) : "";
  return path.split("?")[0] || "";
}

function flush() {
  window.clearTimeout(writeTimer);
  writeTimer = 0;
  if (!pendingKey) return;
  try {
    window.sessionStorage.setItem(
      keyOf(pendingKey),
      String(Math.max(0, pendingTop))
    );
  } catch {
    // Ignore storage restrictions in WeChat private mode.
  }
  pendingKey = "";
}

function queueWrite(key, top) {
  pendingKey = String(key || "");
  pendingTop = Math.max(0, top);
  window.clearTimeout(writeTimer);
  writeTimer = window.setTimeout(flush, WRITE_DELAY);
}

export function readPageScroll(key) {
  try {
    const value = Number(window.sessionStorage.getItem(keyOf(key)));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function savePageScrollNow(
  key = currentRouteKey(),
  top = currentScrollTop()
) {
  if (!key) return;
  pendingKey = "";
  pendingTop = 0;
  window.clearTimeout(writeTimer);
  writeTimer = 0;
  try {
    window.sessionStorage.setItem(keyOf(key), String(Math.max(0, top)));
  } catch {
    // Ignore storage restrictions.
  }
}

export function setPageScrollNavigating(value, key = currentRouteKey()) {
  if (value) {
    // Route changes can reset scroll to 0 before the page is deactivated,
    // so persist the current position synchronously before the navigation.
    savePageScrollNow(key, currentScrollTop());
    navigating = true;
    return;
  }
  navigating = false;
}

export function usePageScroll(routeName = "") {
  const route = useRoute();
  let active = false;
  let restoreTimer = 0;
  let frame = 0;

  function routeMatches() {
    return !routeName || route.name === routeName;
  }

  function save() {
    if (!active || navigating || !routeMatches()) return;
    queueWrite(route.path, currentScrollTop());
  }

  function restore() {
    active = true;
    if (!routeMatches()) return;
    const top = readPageScroll(route.path);
    if (!top) return;
    let attempts = 0;
    window.clearTimeout(restoreTimer);
    const apply = () => {
      if (!active || !routeMatches()) return;
      window.scrollTo(0, top);
      if (Math.abs(currentScrollTop() - top) > 2 && attempts < 14) {
        attempts += 1;
        restoreTimer = window.setTimeout(apply, attempts < 5 ? 48 : 110);
      }
    };
    nextTick(() => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() =>
        window.requestAnimationFrame(apply)
      );
    });
  }

  function flushCurrent() {
    if (!active || !routeMatches()) return;
    savePageScrollNow(route.path, currentScrollTop());
  }

  function onPageHide() {
    flushCurrent();
  }

  function onPageShow(event) {
    if (event.persisted) restore();
  }

  function onVisibilityChange() {
    if (document.visibilityState === "hidden") flushCurrent();
  }

  onMounted(() => {
    window.addEventListener("scroll", save, { passive: true });
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisibilityChange);
    restore();
  });

  onActivated(restore);

  onDeactivated(() => {
    flushCurrent();
    active = false;
    window.clearTimeout(restoreTimer);
    window.cancelAnimationFrame(frame);
  });

  onBeforeUnmount(() => {
    flushCurrent();
    active = false;
    window.clearTimeout(restoreTimer);
    window.cancelAnimationFrame(frame);
    window.removeEventListener("scroll", save);
    window.removeEventListener("pagehide", onPageHide);
    window.removeEventListener("pageshow", onPageShow);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  });
}
