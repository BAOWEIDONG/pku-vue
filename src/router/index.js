import { createRouter, createWebHashHistory } from "vue-router";
import { useSessionStore } from "@/stores/session";
import { setPageScrollNavigating } from "@/composables/usePageScroll";
import {
  beginRouteLoading,
  endRouteLoading
} from "@/composables/useNavigationProgress";
import ClientShell from "@/layouts/ClientShell.vue";
import AdminShell from "@/layouts/AdminShell.vue";
import HomePage from "@/pages/HomePage.vue";
import ExpertsPage from "@/pages/ExpertsPage.vue";
import AppointmentsPage from "@/pages/AppointmentsPage.vue";
import MePage from "@/pages/MePage.vue";
import AdminLoginPage from "@/pages/AdminLoginPage.vue";
import AdminAppointmentsPage from "@/pages/admin/AdminAppointmentsPage.vue";
import AdminDemandsPage from "@/pages/admin/AdminDemandsPage.vue";
import AdminSlotsPage from "@/pages/admin/AdminSlotsPage.vue";
import AdminExpertsPage from "@/pages/admin/AdminExpertsPage.vue";
import AdminThemesPage from "@/pages/admin/AdminThemesPage.vue";
import AdminTemplatesPage from "@/pages/admin/AdminTemplatesPage.vue";
import AdminMarketingPage from "@/pages/admin/AdminMarketingPage.vue";
import AdminHospitalsPage from "@/pages/admin/AdminHospitalsPage.vue";
import AdminInstitutionsPage from "@/pages/admin/AdminInstitutionsPage.vue";
import AdminLogsPage from "@/pages/admin/AdminLogsPage.vue";

const routes = [
  {
    path: "/login",
    name: "Login",
    component: () => import("@/pages/LoginPage.vue"),
    meta: { title: "机构登录" }
  },
  {
    path: "/profile/complete",
    name: "ProfileComplete",
    component: () => import("@/pages/ProfileCompletePage.vue"),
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
        component: () => import("@/pages/ExpertDetailPage.vue"),
        meta: { hideTopbar: true, hideTabbar: true }
      },
      {
        path: "themes",
        name: "Themes",
        component: () => import("@/pages/ThemesPage.vue")
      },
      {
        path: "themes/:month",
        name: "ThemeDetail",
        component: () => import("@/pages/ThemeDetailPage.vue"),
        meta: { hideTopbar: true, hideTabbar: true }
      },
      {
        path: "booking",
        name: "Booking",
        component: () => import("@/pages/BookingPage.vue"),
        meta: { requireClient: true, hideTopbar: true, hideTabbar: true }
      },
      {
        path: "appointments",
        name: "Appointments",
        component: AppointmentsPage,
        meta: { requireClient: true }
      },
      {
        path: "appointments/:id",
        name: "AppointmentDetail",
        component: () => import("@/pages/AppointmentDetailPage.vue"),
        meta: { requireClient: true, hideTopbar: true, hideTabbar: true }
      },
      {
        path: "demands",
        name: "Demands",
        component: () => import("@/pages/DemandsPage.vue"),
        meta: { requireClient: true }
      },
      {
        path: "demands/new",
        name: "DemandNew",
        component: () => import("@/pages/DemandNewPage.vue"),
        meta: { requireClient: true, hideTopbar: true, hideTabbar: true }
      },
      {
        path: "demands/:id",
        name: "DemandDetail",
        component: () => import("@/pages/DemandDetailPage.vue"),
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
        component: () => import("@/pages/ProfilePage.vue"),
        meta: { requireClient: true }
      },
      {
        path: "marketing",
        name: "Marketing",
        component: () => import("@/pages/MarketingPage.vue"),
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
        component: () => import("@/pages/admin/AdminAppointmentDetailPage.vue")
      },
      {
        path: "demands",
        name: "AdminDemands",
        component: AdminDemandsPage
      },
      {
        path: "demands/:id",
        name: "AdminDemandDetail",
        component: () => import("@/pages/admin/AdminDemandDetailPage.vue")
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
        component: () => import("@/pages/admin/AdminExpertEditorPage.vue")
      },
      {
        path: "experts/:id/edit",
        name: "AdminExpertEdit",
        component: () => import("@/pages/admin/AdminExpertEditorPage.vue")
      },
      {
        path: "themes",
        name: "AdminThemes",
        component: AdminThemesPage
      },
      {
        path: "themes/:id",
        name: "AdminThemeEditor",
        component: () => import("@/pages/admin/AdminThemeEditorPage.vue")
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
        meta: { superadmin: true }
      },
      {
        path: "accounts",
        name: "AdminAccounts",
        component: () => import("@/pages/admin/AdminAccountsPage.vue")
      },
      {
        path: "institutions",
        name: "AdminInstitutions",
        component: AdminInstitutionsPage,
        meta: { superadmin: true }
      },
      {
        path: "logs",
        name: "AdminLogs",
        component: AdminLogsPage,
        meta: { superadmin: true }
      },
      {
        path: "manage",
        name: "AdminManage",
        component: () => import("@/pages/admin/AdminManagePage.vue")
      },
      {
        path: "me",
        name: "AdminMe",
        component: () => import("@/pages/admin/AdminMePage.vue")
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
    if (savedPosition) return savedPosition;
    if (to.hash) return { el: to.hash, behavior: "smooth" };
    if (to.path === from.path) return false;
    return { top: 0 };
  }
});

router.beforeEach((to) => {
  beginRouteLoading();
  setPageScrollNavigating(true);
  const session = useSessionStore();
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
    if (to.meta.superadmin && !session.isSuperadmin) {
      return { path: "/admin" };
    }
  }
  return true;
});

router.afterEach(() => {
  setPageScrollNavigating(false);
  endRouteLoading();
});

router.onError(() => {
  endRouteLoading();
});

router.afterEach((to) => {
  document.title = `${to.meta.title || "名医入企"} · 北京大学国际医院`;
});

export default router;
