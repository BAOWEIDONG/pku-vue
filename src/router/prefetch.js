let adminPrefetchStarted = false;

/**
 * 院方工作台菜单较多，登录后空闲预取常用页面代码块，
 * 避免首次切换到号源/专家/主题时停留在上一页等待。
 */
export function prefetchAdminRoutes() {
  if (adminPrefetchStarted) return;
  adminPrefetchStarted = true;
  const connection = navigator.connection || navigator.mozConnection;
  if (connection?.saveData) return;
  const loaders = [
    () => import("@/pages/admin/AdminDemandsPage.vue"),
    () => import("@/pages/admin/AdminSlotsPage.vue"),
    () => import("@/pages/admin/AdminExpertsPage.vue"),
    () => import("@/pages/admin/AdminThemesPage.vue"),
    () => import("@/pages/admin/AdminTemplatesPage.vue"),
    () => import("@/pages/admin/AdminMarketingPage.vue"),
    () => import("@/pages/admin/AdminHospitalsPage.vue"),
    () => import("@/pages/admin/AdminAccountsPage.vue"),
    () => import("@/pages/admin/AdminInstitutionsPage.vue"),
    () => import("@/pages/admin/AdminLogsPage.vue"),
    () => import("@/pages/admin/AdminManagePage.vue"),
    () => import("@/pages/admin/AdminMePage.vue"),
    () => import("@/pages/admin/AdminAppointmentDetailPage.vue"),
    () => import("@/pages/admin/AdminDemandDetailPage.vue"),
    () => import("@/pages/admin/AdminExpertEditorPage.vue"),
    () => import("@/pages/admin/AdminThemeEditorPage.vue")
  ];
  const run = () => loaders.forEach((load) => load().catch(() => {}));
  const idle = window.requestIdleCallback
    ? window.requestIdleCallback.bind(window)
    : (callback) => window.setTimeout(callback, 1000);
  idle(run, { timeout: 3000 });
}
