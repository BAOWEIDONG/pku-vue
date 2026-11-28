import { ref } from "vue";

/**
 * 路由切换的可视反馈。
 * 微信内置浏览器与 GitHub Pages 冷启动时，懒加载 chunk 可能耗时数秒，
 * 没有反馈会让用户以为「点了没反应」。这里统一驱动顶部进度条。
 */
export const routeLoading = ref(false);
let visibleTimer = 0;
let hideTimer = 0;

export function beginRouteLoading() {
  window.clearTimeout(hideTimer);
  if (routeLoading.value) return;
  // 200ms 内完成的切换不闪进度条，避免快速切换时闪烁。
  visibleTimer = window.setTimeout(() => {
    routeLoading.value = true;
  }, 200);
}

export function endRouteLoading() {
  window.clearTimeout(visibleTimer);
  window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => {
    routeLoading.value = false;
  }, 180);
}
