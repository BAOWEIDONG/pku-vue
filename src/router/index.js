import { createRouter, createWebHashHistory } from "vue-router";
import { useSessionStore } from "@/stores/session";
import { setPageScrollNavigating } from "@/composables/usePageScroll";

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
    component: () => import("@/layouts/ClientShell.vue"),
    children: [
      {
        path: "",
        name: "Home",
        component: () => import("@/pages/HomePage.vue")
      },
      {
        path: "experts",
        name: "Experts",
        component: () => import("@/pages/ExpertsPage.vue")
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
        component: () => import("@/pages/AppointmentsPage.vue"),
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
        component: () => import("@/pages/MePage.vue")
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
    component: () => import("@/pages/AdminLoginPage.vue"),
    meta: { title: "院方登录" }
  },
  {
    path: "/admin",
    component: () => import("@/layouts/AdminShell.vue"),
    meta: { requireAdmin: true },
    children: [
      {
        path: "",
        name: "AdminWorkbench",
        component: () => import("@/pages/admin/AdminWorkbenchPage.vue")
      },
      {
        path: "appointments",
        name: "AdminAppointments",
        component: () => import("@/pages/admin/AdminAppointmentsPage.vue")
      },
      {
        path: "appointments/:id",
        name: "AdminAppointmentDetail",
        component: () => import("@/pages/admin/AdminAppointmentDetailPage.vue")
      },
      {
        path: "demands",
        name: "AdminDemands",
        component: () => import("@/pages/admin/AdminDemandsPage.vue")
      },
      {
        path: "demands/:id",
        name: "AdminDemandDetail",
        component: () => import("@/pages/admin/AdminDemandDetailPage.vue")
      },
      {
        path: "slots",
        name: "AdminSlots",
        component: () => import("@/pages/admin/AdminSlotsPage.vue")
      },
      {
        path: "experts",
        name: "AdminExperts",
        component: () => import("@/pages/admin/AdminExpertsPage.vue")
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
        component: () => import("@/pages/admin/AdminThemesPage.vue")
      },
      {
        path: "themes/:id",
        name: "AdminThemeEditor",
        component: () => import("@/pages/admin/AdminThemeEditorPage.vue")
      },
      {
        path: "templates",
        name: "AdminTemplates",
        component: () => import("@/pages/admin/AdminTemplatesPage.vue")
      },
      {
        path: "marketing",
        name: "AdminMarketing",
        component: () => import("@/pages/admin/AdminMarketingPage.vue")
      },
      {
        path: "hospitals",
        name: "AdminHospitals",
        component: () => import("@/pages/admin/AdminHospitalsPage.vue"),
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
        component: () => import("@/pages/admin/AdminInstitutionsPage.vue"),
        meta: { superadmin: true }
      },
      {
        path: "logs",
        name: "AdminLogs",
        component: () => import("@/pages/admin/AdminLogsPage.vue"),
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
