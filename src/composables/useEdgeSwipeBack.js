import { onBeforeUnmount, onMounted } from "vue";

export function useEdgeSwipeBack(router, fallback = "/") {
  let start = null;

  function onTouchStart(event) {
    if (document.body.classList.contains("is-locked")) return;
    const touch = event.touches?.[0];
    if (!touch || touch.clientX > 28) return;
    start = {
      x: touch.clientX,
      y: touch.clientY,
      at: Date.now()
    };
  }

  function onTouchEnd(event) {
    if (!start) return;
    const touch = event.changedTouches?.[0];
    const current = start;
    start = null;
    if (!touch || Date.now() - current.at > 700) return;
    const dx = touch.clientX - current.x;
    const dy = touch.clientY - current.y;
    if (dx < 76 || Math.abs(dy) > 64 || dx < Math.abs(dy) * 1.2) return;
    if (window.history.state?.back) router.back();
    else router.replace(fallback);
  }

  function reset() {
    start = null;
  }

  onMounted(() => {
    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchend", onTouchEnd, { passive: true });
    document.addEventListener("touchcancel", reset, { passive: true });
  });

  onBeforeUnmount(() => {
    document.removeEventListener("touchstart", onTouchStart);
    document.removeEventListener("touchend", onTouchEnd);
    document.removeEventListener("touchcancel", reset);
  });
}
