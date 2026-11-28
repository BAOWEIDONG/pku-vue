import {
  nextTick,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted
} from "vue";
import { useRoute } from "vue-router";

const PREFIX = "pku_vue_scroll_";
let navigating = false;

export function setPageScrollNavigating(value) {
  navigating = value;
}

function readPosition(key) {
  try {
    const value = Number(window.sessionStorage.getItem(`${PREFIX}${key}`));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function writePosition(key, value) {
  try {
    window.sessionStorage.setItem(`${PREFIX}${key}`, String(Math.max(0, value)));
  } catch {
    // Ignore storage restrictions in WeChat private mode.
  }
}

export function usePageScroll(routeName = "") {
  const route = useRoute();
  let active = true;
  let frame = 0;

  function storageKey() {
    return route.fullPath;
  }

  function save() {
    if (!active || navigating) return;
    if (routeName && route.name !== routeName) return;
    window.cancelAnimationFrame(frame);
    frame = window.requestAnimationFrame(() => {
      writePosition(storageKey(), window.scrollY);
    });
  }

  function restore() {
    active = true;
    const top = readPosition(storageKey());
    if (!top) return;
    nextTick(() => {
      let attempts = 0;
      const apply = () => {
        if (!active) return;
        window.scrollTo({ top, behavior: "instant" });
        if (Math.abs(window.scrollY - top) > 2 && attempts < 8) {
          attempts += 1;
          window.setTimeout(apply, 80);
        }
      };
      window.requestAnimationFrame(() => window.requestAnimationFrame(apply));
    });
  }

  onMounted(() => {
    window.addEventListener("scroll", save, { passive: true });
    restore();
  });

  onActivated(restore);

  onDeactivated(() => {
    active = false;
  });

  onBeforeUnmount(() => {
    active = false;
    window.removeEventListener("scroll", save);
    window.cancelAnimationFrame(frame);
  });
}
