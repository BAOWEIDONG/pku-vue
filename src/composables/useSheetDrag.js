import { onBeforeUnmount, onMounted } from "vue";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/bodyLock";

/**
 * 详情类弹层：支持下拉关闭，并在打开期间锁定背景滚动。
 */
export function useSheetDrag(close, options = {}) {
  const { autoLock = true } = options;
  let startY = 0;
  let delta = 0;
  let sheet = null;
  let fromBody = false;

  function onTouchStart(event) {
    const point = event.touches?.[0];
    if (!point) return;
    startY = point.clientY;
    delta = 0;
    sheet = event.currentTarget;
    fromBody = Boolean(event.target.closest?.(".sheet__body"));
  }

  function onTouchMove(event) {
    if (!sheet) return;
    const point = event.touches?.[0];
    if (!point) return;
    const body = sheet.querySelector(".sheet__body");
    if (fromBody && body && body.scrollTop > 0) return;
    delta = Math.max(0, point.clientY - startY);
    if (delta > 0) {
      sheet.style.transform = `translate(-50%, ${delta}px)`;
      sheet.style.transition = "none";
    }
  }

  function onTouchEnd() {
    if (!sheet) return;
    sheet.style.transform = "";
    sheet.style.transition = "";
    const shouldClose = delta > 96;
    delta = 0;
    sheet = null;
    fromBody = false;
    if (shouldClose) close();
  }

  if (autoLock) {
    onMounted(lockBodyScroll);
    onBeforeUnmount(unlockBodyScroll);
  }

  return { onTouchStart, onTouchMove, onTouchEnd };
}
