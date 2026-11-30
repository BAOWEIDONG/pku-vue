import { computed, ref } from "vue";
import { STORAGE_KEYS } from "@/constants";
import { readStorage, writeStorage } from "@/repositories/storage";

const FONT_MODES = new Set(["standard", "large"]);
const mode = ref("standard");

function normalize(value) {
  return FONT_MODES.has(value) ? value : "standard";
}

function applyToDocument(value) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("is-large-type", value === "large");
}

export function initializeFontScale() {
  mode.value = normalize(readStorage(STORAGE_KEYS.fontScale, "standard"));
  applyToDocument(mode.value);
}

export function useFontScale() {
  function setFontMode(nextMode) {
    mode.value = normalize(nextMode);
    writeStorage(STORAGE_KEYS.fontScale, mode.value);
    applyToDocument(mode.value);
  }

  return {
    fontMode: mode,
    isLargeType: computed(() => mode.value === "large"),
    setFontMode
  };
}
