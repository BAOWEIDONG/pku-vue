import { createRouter, createWebHashHistory } from "vue-router";
import { useSessionStore } from "@/stores/session";
import {
  readPageScroll,
  setPageScrollNavigating
} from "@/composables/usePageScroll";
import ClientShell from "@/layouts/ClientShell.vue";
import AdminShell from "@/layouts/AdminShell.vue";
import LoginPage from "@/pages/LoginPage.vue";
import ProfileCompletePage from "@/pages/ProfileCompletePage.vue";
import HomePage from "@/pages/HomePage.vue";
import AdminLoginPage from "@/pages/AdminLoginPage.vue";

const ExpertsPage = () => import("@/pages/ExpertsPage.vue");
const ExpertDetailPage = () => import("@/pages/ExpertDetailPage.vue");
const ThemesPage = () => import("@/pages/ThemesPage.vue");
const ThemeDetailPage = () => import("@/pages/ThemeDetailPage.vue");
const BookingPage = () => import("@/pages/BookingPage.vue");
const AppointmentsPage = () => import("@/pages/AppointmentsPage.vue");
const AppointmentDetailPage = () =>
  import("@/pages/AppointmentDetailPage.vue");
const DemandsPage = () => import("@/pages/DemandsPage.vue");
const DemandNewPage = () => import("@/pages/DemandNewPage.vue");
const DemandDetailPage = () => import("@/pages/DemandDetailPage.vue");
const MePage = () => import("@/pages/MePage.vue");
const ProfilePage = () => import("@/pages/ProfilePage.vue");
const MarketingPage = () => import("@/pages/MarketingPage.vue");
const AdminAppointmentsPage = () =>
  import("@/pages/admin/AdminAppointmentsPage.vue");
const AdminAppointmentDetailPage = () =>
  import("@/pages/admin/AdminAppointmentDetailPage.vue");
const AdminDemandsPage = () => import("@/pages/admin/AdminDemandsPage.vue");
const AdminDemandDetailPage = () =>
  import("@/pages/admin/AdminDemandDetailPage.vue");
const AdminSlotsPage = () => import("@/pages/admin/AdminSlotsPage.vue");
const AdminExpertsPage = () => import("@/pages/admin/AdminExpertsPage.vue");
const AdminExpertEditorPage = () =>
  import("@/pages/admin/AdminExpertEditorPage.vue");
const AdminThemesPage = () => import("@/pages/admin/AdminThemesPage.vue");
const AdminThemeEditorPage = () =>
  import("@/pages/admin/AdminThemeEditorPage.vue");
const AdminTemplatesPage = () => import("@/pages/admin/AdminTemplatesPage.vue");
const AdminMarketingPage = () => import("@/pages/admin/AdminMarketingPage.vue");
const AdminHospitalsPage = () => import("@/pages/admin/AdminHospitalsPage.vue");
const AdminAccountsPage = () => import("@/pages/admin/AdminAccountsPage.vue");
const AdminInstitutionsPage = () =>
  import("@/pages/admin/AdminInstitutionsPage.vue");
const AdminLogsPage = () => import("@/pages/admin/AdminLogsPage.vue");
const AdminManagePage = () => import("@/pages/admin/AdminManagePage.vue");
const AdminMePage = () => import("@/pages/admin/AdminMePage.vue");

const routes = [
  {
    path: "/login",
    name: "Login",
    component: LoginPage,
    meta: { title: "机构登录" }
  },
  {
    path: "/profile/complete",
    name: "ProfileComplete",
    component: ProfileCompletePage,
    meta: { title: "完善企业资料", requireClient: true }
  },
  {
    path: "/",
    component: ClientShell,
    children: [
      {
        path: "",
        name: "Home",
        component: HomePage
      },
      {
        path: "experts",
        name: "Experts",
        component: ExpertsPage
      },
      {
        path: "experts/:id",
        name: "ExpertDetail",
        component: ExpertDetailPage,
        meta: { hideTopbar: true, hideTabbar: true }
      },
      {
        path: "themes",
        name: "Themes",
        component: ThemesPage
      },
      {
        path: "themes/:month",
        name: "ThemeDetail",
        component: ThemeDetailPage,
        meta: { hideTopbar: true, hideTabbar: true }
      },
      {
        path: "booking",
        name: "Booking",
        component: BookingPage,
        meta: { requireClient: true, hideTopbar: true, hideTabbar: true }
      },
      {
        path: "appointments",
        name: "Appointments",
        component: AppointmentsPage
      },
      {
        path: "appointments/:id",
        name: "AppointmentDetail",
        component: AppointmentDetailPage,
        meta: { requireClient: true, hideTopbar: true, hideTabbar: true }
      },
      {
        path: "demands",
        name: "Demands",
        component: DemandsPage,
        meta: { requireClient: true }
      },
      {
        path: "demands/new",
        name: "DemandNew",
        component: DemandNewPage,
        meta: { requireClient: true, hideTopbar: true, hideTabbar: true }
      },
      {
        path: "demands/:id",
        name: "DemandDetail",
        component: DemandDetailPage,
        meta: { requireClient: true, hideTopbar: true, hideTabbar: true }
      },
      {
        path: "me",
        name: "Me",
        component: MePage
      },
      {
        path: "profile",
        name: "Profile",
        component: ProfilePage,
        meta: { requireClient: true }
      },
      {
        path: "marketing",
        name: "Marketing",
        component: MarketingPage,
        meta: { requireClient: true }
      }
    ]
  },
  {
    path: "/admin/login",
    name: "AdminLogin",
    component: AdminLoginPage,
    meta: { title: "院方登录" }
  },
  {
    path: "/admin",
    component: AdminShell,
    meta: { requireAdmin: true },
    children: [
      {
        path: "",
        redirect: { name: "AdminAppointments" }
      },
      {
        path: "appointments",
        name: "AdminAppointments",
        component: AdminAppointmentsPage
      },
      {
        path: "appointments/:id",
        name: "AdminAppointmentDetail",
        component: AdminAppointmentDetailPage
      },
      {
        path: "demands",
        name: "AdminDemands",
        component: AdminDemandsPage
      },
      {
        path: "demands/:id",
        name: "AdminDemandDetail",
        component: AdminDemandDetailPage
      },
      {
        path: "slots",
        name: "AdminSlots",
        component: AdminSlotsPage
      },
      {
        path: "experts",
        name: "AdminExperts",
        component: AdminExpertsPage
      },
      {
        path: "experts/new",
        name: "AdminExpertNew",
        component: AdminExpertEditorPage
      },
      {
        path: "experts/:id/edit",
        name: "AdminExpertEdit",
        component: AdminExpertEditorPage
      },
      {
        path: "themes",
        name: "AdminThemes",
        component: AdminThemesPage
      },
      {
        path: "themes/:id",
        name: "AdminThemeEditor",
        component: AdminThemeEditorPage
      },
      {
        path: "templates",
        name: "AdminTemplates",
        component: AdminTemplatesPage
      },
      {
        path: "marketing",
        name: "AdminMarketing",
        component: AdminMarketingPage
      },
      {
        path: "hospitals",
        name: "AdminHospitals",
        component: AdminHospitalsPage,
        meta: { globalAdmin: true }
      },
      {
        path: "accounts",
        name: "AdminAccounts",
        component: AdminAccountsPage
      },
      {
        path: "institutions",
        name: "AdminInstitutions",
        component: AdminInstitutionsPage,
        meta: { globalAdmin: true }
      },
      {
        path: "logs",
        name: "AdminLogs",
        component: AdminLogsPage,
        meta: { globalAdmin: true }
      },
      {
        path: "manage",
        name: "AdminManage",
        component: AdminManagePage
      },
      {
        path: "me",
        name: "AdminMe",
        component: AdminMePage
      }
    ]
  },
  {
    path: "/:pathMatch(.*)*",
    redirect: "/"
  }
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      const savedTop = Number(savedPosition.top) || 0;
      if (savedTop > 0) return savedPosition;
      const remembered = readPageScroll(to.path);
      return remembered ? { left: 0, top: remembered } : savedPosition;
    }
    if (to.hash) return { el: to.hash, behavior: "smooth" };
    if (to.path === from.path) return false;
    return { left: 0, top: 0 };
  }
});

let startupEntryChecked = false;

/**
 * 冷启动落点：仅院方登录时直接进入院方工作台；
 * 机构与院方同时登录时仍默认机构端。
 * 只在一次应用启动的最初入口判断，避免影响工作台“返回客户端”等主动导航。
 */
export function redirectStartupEntry() {
  startupEntryChecked = true;
  const session = useSessionStore();
  const current = router.currentRoute.value;
  if (
    current.path === "/" &&
    session.isAdminLoggedIn &&
    (session.lastPortal === "admin" || !session.isClientLoggedIn)
  ) {
    return router.replace("/admin");
  }
  return Promise.resolve();
}

router.beforeEach((to) => {
  const current = router.currentRoute.value;
  setPageScrollNavigating(true, current.matched.length ? current.path : "");
  const session = useSessionStore();
  if (!startupEntryChecked) {
    startupEntryChecked = true;
    if (
      to.path === "/" &&
      session.isAdminLoggedIn &&
      (session.lastPortal === "admin" || !session.isClientLoggedIn)
    ) {
      return { path: "/admin" };
    }
  }
  if (to.meta.requireClient && !session.isClientLoggedIn) {
    return { path: "/login", query: { redirect: to.fullPath } };
  }
  if (
    to.meta.requireClient &&
    session.isClientLoggedIn &&
    !session.currentUser?.profileCompleted &&
    to.name !== "ProfileComplete"
  ) {
    return { path: "/profile/complete", query: { redirect: to.fullPath } };
  }
  if (to.meta.requireAdmin) {
    if (!session.isAdminLoggedIn) {
      return { path: "/admin/login", query: { redirect: to.fullPath } };
    }
    if (to.meta.globalAdmin && !session.hasGlobalAdminScope) {
      return { path: "/admin" };
    }
  }
  return true;
});

router.afterEach(() => {
  setPageScrollNavigating(false);
});

router.afterEach((to) => {
  if (!["Login", "AdminLogin"].includes(to.name)) {
    const session = useSessionStore();
    session.rememberPortal(
      to.path.startsWith("/admin") ? "admin" : "client"
    );
  }
  document.title = `${to.meta.title || "名医入企"} · 北京大学国际医院`;
});

let prefetchStarted = false;

/**
 * 首屏稳定后预取主路径代码块，减少第一次点击底部导航时的白屏等待。
 * 只预取代码，不预取任何业务数据。
 */
export function prefetchPrimaryRoutes() {
  if (prefetchStarted) return;
  prefetchStarted = true;
  const connection = navigator.connection || navigator.mozConnection;
  if (connection?.saveData) return;
  const run = () => {
    [
      ExpertsPage,
      ThemesPage,
      AppointmentsPage,
      DemandsPage,
      MePage,
      BookingPage
    ].forEach((load) => load().catch(() => {}));
  };
  const idle = window.requestIdleCallback
    ? window.requestIdleCallback.bind(window)
    : (callback) => window.setTimeout(callback, 1200);
  idle(run, { timeout: 3500 });
}

export default router;
