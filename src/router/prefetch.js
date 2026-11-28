/**
 * 预热高频路由的异步 chunk。
 *
 * GitHub Pages / 微信弱网下，首次点击底部导航要等 2–15 秒才拉到 chunk，
 * 表现为「点了没反应」。首屏渲染完成后在空闲时段预取，点击即可秒开。
 */
const warmers = [
  () => import("@/pages/ThemesPage.vue"),
  () => import("@/pages/DemandNewPage.vue"),
  () => import("@/pages/admin/AdminAppointmentDetailPage.vue")
];

let warmed = false;

export function warmRoutes() {
  if (warmed) return;
  warmed = true;
  const run = () => {
    warmers.reduce(
      (chain, load) =>
        chain.then(() =>
          load().catch(() => {
            // 预取失败不影响真实导航，用户点击时仍会重新请求。
          })
        ),
      Promise.resolve()
    );
  };
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(run, { timeout: 2500 });
  } else {
    window.setTimeout(run, 800);
  }
}
