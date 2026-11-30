<template>
  <div class="admin-screen">
    <header class="admin-topbar">
      <div class="admin-topbar__brand">
        <img :src="logoUrl()" alt="北京大学国际医院" />
        <div>
          <strong>{{ session.currentAdmin?.name }} · {{ roleLabel }}</strong>
          <span>
            {{ hospitalLabel }} ·
            <a :href="`tel:${session.currentAdmin?.phone || ''}`">
              {{ session.currentAdmin?.phone }}
            </a>
          </span>
        </div>
      </div>
      <div class="admin-topbar__actions">
        <button
          class="icon-button"
          type="button"
          aria-label="返回客户端"
          @click="closeWorkbench"
        >
          <AppIcon name="x" :size="16" />
        </button>
        <button
          class="icon-button"
          type="button"
          aria-label="退出登录"
          @click="logout"
        >
          <AppIcon name="logout" :size="16" />
        </button>
      </div>
    </header>

    <div v-if="session.isAdminViewer" class="admin-readonly-banner">
      <AppIcon name="shield" :size="14" />
      <span>
        <strong>只读查看</strong>
        可查看集团全部医院、项目与配置数据，不能新增、编辑、保存或停用。
      </span>
    </div>

    <main class="admin-content">
      <div v-if="showChrome" class="admin-page-head">
        <div>
          <h1>{{ pageMeta.title }}</h1>
          <p>{{ pageMeta.subtitle }}</p>
        </div>
        <button
          v-if="route.name === 'AdminExperts' && canCreateForHospital"
          class="btn btn--primary btn--sm"
          type="button"
          @click="dispatchAdminAction('expert-add')"
        >
          <AppIcon name="plus" :size="14" />
          新增专家
        </button>
        <button
          v-else-if="route.name === 'AdminTemplates' && canCreateForHospital"
          class="btn btn--primary btn--sm"
          type="button"
          @click="openTemplateAdd"
        >
          <AppIcon name="plus" :size="14" />
          新增模版
        </button>
        <button
          v-else-if="route.name === 'AdminHospitals' && session.canEditAdmin"
          class="btn btn--primary btn--sm"
          type="button"
          @click="dispatchAdminAction('hospital-add')"
        >
          <AppIcon name="plus" :size="13" />
          新增医院
        </button>
        <button
          v-else-if="route.name === 'AdminInstitutions' && session.canEditAdmin"
          class="btn btn--primary btn--sm"
          type="button"
          @click="dispatchAdminAction('institution-add')"
        >
          <AppIcon name="plus" :size="14" />
          开通机构
        </button>
        <span v-else class="admin-page-head__date">{{ pageMeta.badge }}</span>
      </div>

      <div v-if="showChrome" class="admin-tabs" role="tablist">
        <RouterLink
          v-for="tab in tabs"
          :key="tab.id"
          :to="tab.to"
          custom
          v-slot="{ navigate }"
        >
          <button
            type="button"
            role="tab"
            :aria-selected="isActive(tab)"
            :class="{ 'is-active': isActive(tab) }"
            @click="navigate"
          >
            {{ tab.label }}
            <i v-if="tab.badge">{{ tab.badge }}</i>
          </button>
        </RouterLink>
      </div>
      <RouterView v-slot="{ Component, route: currentRoute }">
        <KeepAlive
          :include="[
            'AdminAppointments',
            'AdminDemands',
            'AdminExperts',
            'AdminSlots',
            'AdminThemes',
            'AdminTemplates'
          ]"
        >
          <component :is="Component" :key="currentRoute.name || currentRoute.path" />
        </KeepAlive>
      </RouterView>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ADMIN_ROLES } from "@/constants";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useEdgeSwipeBack } from "@/composables/useEdgeSwipeBack";
import { prefetchAdminRoutes } from "@/router/prefetch";
import { logoUrl } from "@/utils/assets";
import AppIcon from "@/components/AppIcon.vue";

const router = useRouter();
const route = useRoute();
const session = useSessionStore();
const catalog = useCatalogStore();
const booking = useBookingStore();
const pending = ref("");
useEdgeSwipeBack(router, "/admin");
onMounted(prefetchAdminRoutes);

const PAGE_META = {
  AdminAppointments: {
    title: "预约管理",
    subtitle: "接单、填写方案并与机构确认"
  },
  AdminDemands: {
    title: "需求池",
    subtitle: "机构提需后电话沟通并协助匹配"
  },
  AdminSlots: {
    title: "号源配置",
    subtitle: "按天配置，不划分时间段"
  },
  AdminExperts: {
    title: "专家配置",
    subtitle: "维护本院专家资料、服务类型与预约周期"
  },
  AdminHospitals: {
    title: "医院与账号",
    subtitle: "统一维护医院、运营账号与平台权限"
  },
  AdminThemes: {
    title: "时令主题",
    subtitle: "按月维护主题内容并绑定本院专家"
  },
  AdminTemplates: {
    title: "方案模版",
    subtitle: "维护活动方案字段，填写时可一键导入"
  },
  AdminMarketing: {
    title: "展业海报",
    subtitle: "官方海报可直接分享，本院自有海报由你上传维护"
  },
  AdminInstitutions: {
    title: "机构账号",
    subtitle: "配置可登录的机构手机号白名单"
  },
  AdminLogs: {
    title: "操作日志",
    subtitle: "关键配置与履约操作留痕"
  }
};
const CHROME_ROUTES = new Set(Object.keys(PAGE_META));

const roleLabel = computed(
  () =>
    session.currentAdmin?.role === "operator"
      ? "医院运营"
      : ADMIN_ROLES[session.currentAdmin?.role]?.label || "院方账号"
);
const hospitalLabel = computed(
  () =>
    catalog.hospitalById(session.adminHospitalId)?.name ||
    (session.hasGlobalAdminScope ? "全部医院" : "未绑定医院")
);
const showChrome = computed(() => CHROME_ROUTES.has(String(route.name || "")));
const currentScopeHospitalId = computed(() =>
  catalog.adminScopeFor(String(route.name || ""))
);
const canCreateForHospital = computed(
  () =>
    session.canEditAdmin &&
    (!session.hasGlobalAdminScope || Boolean(currentScopeHospitalId.value))
);
const pageMeta = computed(() => {
  const base = PAGE_META[route.name] || PAGE_META.AdminAppointments;
  const hospitalRequiredPages = new Set([
    "AdminSlots",
    "AdminExperts",
    "AdminThemes",
    "AdminTemplates"
  ]);
  const scopeBadge =
    session.hasGlobalAdminScope &&
    hospitalRequiredPages.has(String(route.name || "")) &&
    !currentScopeHospitalId.value
      ? "未选择医院"
      : hospitalLabel.value;
  if (route.name === "AdminDemands") {
    return {
      ...base,
      badge: `${booking.adminDemands({ status: "pending" }).length} 条待联系`
    };
  }
  if (route.name === "AdminMarketing") {
    return {
      ...base,
      badge: `${booking.posters.length} 张可分享`
    };
  }
  if (route.name === "AdminLogs") {
    return {
      ...base,
      badge: `最近 ${booking.operationLogs.length} 条`
    };
  }
  return { ...base, badge: scopeBadge };
});

const tabs = computed(() => {
  const pendingOrders = booking
    .adminAppointments()
    .filter(
      (item) =>
        !["confirmed", "completed", "cancelled"].includes(item.status)
    ).length;
  const pendingDemands = booking.adminDemands({ status: "pending" }).length;
  const list = [
    {
      id: "appointments",
      label: "预约",
      to: "/admin/appointments",
      badge: pendingOrders ? String(pendingOrders) : ""
    },
    {
      id: "demands",
      label: "需求池",
      to: "/admin/demands",
      badge: pendingDemands ? String(pendingDemands) : ""
    },
    { id: "slots", label: "号源", to: "/admin/slots" },
    { id: "doctors", label: "专家", to: "/admin/experts" }
  ];
  if (session.hasGlobalAdminScope) {
    list.push({ id: "hospitals", label: "医院账号", to: "/admin/hospitals" });
  }
  list.push(
    { id: "themes", label: "时令", to: "/admin/themes" },
    { id: "templates", label: "方案模版", to: "/admin/templates" },
    { id: "marketing", label: "展业", to: "/admin/marketing" }
  );
  if (session.hasGlobalAdminScope) {
    list.push(
      { id: "institutions", label: "机构账号", to: "/admin/institutions" },
      { id: "logs", label: "操作日志", to: "/admin/logs" }
    );
  }
  return list;
});

watch(
  () => route.fullPath,
  () => {
    pending.value = "";
  }
);

function isActive(tab) {
  const target = pending.value || route.path;
  return target === tab.to || target.startsWith(`${tab.to}/`);
}

function closeWorkbench() {
  router.replace("/");
}

function openTemplateAdd() {
  window.dispatchEvent(new CustomEvent("admin:template-add"));
}

function dispatchAdminAction(action) {
  window.dispatchEvent(new CustomEvent(`admin:${action}`));
}

function logout() {
  session.logoutAdmin();
  router.replace("/admin/login");
}
</script>

<style scoped>
.admin-readonly-banner {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin: 78px 16px 0;
  padding: 11px 13px;
  border: 1px solid rgba(44, 95, 160, 0.16);
  border-radius: 14px;
  color: #325173;
  background: linear-gradient(135deg, #f2f7ff, #eaf1fb);
  font-size: 12px;
  line-height: 1.55;
}

.admin-readonly-banner svg {
  flex: none;
  margin-top: 1px;
  color: #2c5f9f;
}

.admin-readonly-banner strong {
  margin-right: 5px;
  color: #173c68;
}
</style>
