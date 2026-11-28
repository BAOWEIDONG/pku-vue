import { onBeforeUnmount, ref, watch } from "vue";

const PREFIX = "pku_vue_ui_";
const WRITE_DELAY = 140;

function keyOf(key) {
  return `${PREFIX}${String(key || "")}`;
}

export function readSessionState(key, fallback) {
  try {
    const raw = window.sessionStorage.getItem(keyOf(key));
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeSessionState(key, value) {
  try {
    window.sessionStorage.setItem(keyOf(key), JSON.stringify(value));
  } catch {
    // Ignore storage restrictions in WeChat private mode.
  }
}

/**
 * 会话内的轻量 UI 状态（筛选、页签等）。刷新或往返详情页后仍能恢复，
 * 但不会像业务数据一样长期留在 localStorage 中。
 */
export function useSessionState(key, initialValue, options = {}) {
  const fallback =
    typeof initialValue === "function" ? initialValue() : initialValue;
  const state = ref(readSessionState(key, fallback));
  let timer = 0;

  function flush() {
    window.clearTimeout(timer);
    timer = 0;
    writeSessionState(key, state.value);
  }

  watch(
    state,
    () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(flush, options.delay || WRITE_DELAY);
    },
    { deep: Boolean(options.deep) }
  );

  onBeforeUnmount(flush);

  return state;
}
