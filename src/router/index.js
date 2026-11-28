import { createRouter, createWebHashHistory } from "vue-router";
import { useSessionStore } from "@/stores/session";
import { setPageScrollNavigating } from "@/composables/usePageScroll";
import ClientShell from "@/layouts/ClientShell.vue";
import AdminShell from "@/layouts/AdminShell.vue";
import LoginPage from "@/pages/LoginPage.vue";
import ProfileCompletePage from "@/pages/ProfileCompletePage.vue";
import HomePage from "@/pages/HomePage.vue";
import ExpertsPage from "@/pages/ExpertsPage.vue";
import ExpertDetailPage from "@/pages/ExpertDetailPage.vue";
import ThemesPage from "@/pages/ThemesPage.vue";
import ThemeDetailPage from "@/pages/ThemeDetailPage.vue";
import BookingPage from "@/pages/BookingPage.vue";
import AppointmentsPage from "@/pages/AppointmentsPage.vue";
import AppointmentDetailPage from "@/pages/AppointmentDetailPage.vue";
import DemandsPage from "@/pages/DemandsPage.vue";
import DemandNewPage from "@/pages/DemandNewPage.vue";
import DemandDetailPage from "@/pages/DemandDetailPage.vue";
import MePage from "@/pages/MePage.vue";
import ProfilePage from "@/pages/ProfilePage.vue";
import MarketingPage from "@/pages/MarketingPage.vue";
import AdminLoginPage from "@/pages/AdminLoginPage.vue";
import AdminAppointmentsPage from "@/pages/admin/AdminAppointmentsPage.vue";
import AdminAppointmentDetailPage from "@/pages/admin/AdminAppointmentDetailPage.vue";
import AdminDemandsPage from "@/pages/admin/AdminDemandsPage.vue";
import AdminDemandDetailPage from "@/pages/admin/AdminDemandDetailPage.vue";
import AdminSlotsPage from "@/pages/admin/AdminSlotsPage.vue";
import AdminExpertsPage from "@/pages/admin/AdminExpertsPage.vue";
import AdminExpertEditorPage from "@/pages/admin/AdminExpertEditorPage.vue";
import AdminThemesPage from "@/pages/admin/AdminThemesPage.vue";
import AdminThemeEditorPage from "@/pages/admin/AdminThemeEditorPage.vue";
import AdminTemplatesPage from "@/pages/admin/AdminTemplatesPage.vue";
import AdminMarketingPage from "@/pages/admin/AdminMarketingPage.vue";
import AdminHospitalsPage from "@/pages/admin/AdminHospitalsPage.vue";
import AdminAccountsPage from "@/pages/admin/AdminAccountsPage.vue";
import AdminInstitutionsPage from "@/pages/admin/AdminInstitutionsPage.vue";
import AdminLogsPage from "@/pages/admin/AdminLogsPage.vue";
import AdminManagePage from "@/pages/admin/AdminManagePage.vue";
import AdminMePage from "@/pages/admin/AdminMePage.vue";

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
        meta: { superadmin: true }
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
    if (savedPosition) return savedPosition;
    if (to.hash) return { el: to.hash, behavior: "smooth" };
    if (to.path === from.path) return false;
    return { top: 0 };
  }
});

router.beforeEach((to) => {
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
});

router.afterEach((to) => {
  document.title = `${to.meta.title || "名医入企"} · 北京大学国际医院`;
});

export default router;
