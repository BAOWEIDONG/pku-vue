<template>
  <div class="app-frame admin-frame">
    <header class="admin-bar">
      <div class="admin-bar__brand">
        <span class="admin-bar__mark">
          <AppIcon name="shield" :size="20" />
        </span>
        <div>
          <strong>院方工作台</strong>
          <small>{{ hospitalLabel }}</small>
        </div>
      </div>
      <button type="button" class="admin-bar__account" @click="showAccount = true">
        <span>{{ accountInitials }}</span>
        <AppIcon name="chevronDown" :size="14" />
      </button>
    </header>
    <main class="app-content admin-content">
      <RouterView v-slot="{ Component, route: currentRoute }">
        <KeepAlive :include="['AdminWorkbench', 'AdminAppointments', 'AdminDemands']">
          <component :is="Component" :key="currentRoute.name || currentRoute.path" />
        </KeepAlive>
      </RouterView>
    </main>
    <AdminTabbar />
    <BottomSheet v-model="showAccount" title="当前账号" eyebrow="院方身份">
      <div class="account-sheet">
        <div class="account-sheet__person">
          <span>{{ accountInitials }}</span>
          <div>
            <strong>{{ session.currentAdmin?.name }}</strong>
            <p>
              {{ roleLabel }} · {{ hospitalLabel }}
            </p>
          </div>
        </div>
        <dl class="summary-list">
          <div><dt>登录账号</dt><dd>{{ session.currentAdmin?.username }}</dd></div>
          <div><dt>联系电话</dt><dd>{{ session.currentAdmin?.phone }}</dd></div>
          <div><dt>数据权限</dt><dd>{{ session.isSuperadmin ? "全部医院" : hospitalLabel }}</dd></div>
        </dl>
        <button type="button" class="btn btn--ghost btn--block" @click="logout">
          <AppIcon name="logout" :size="17" />
          退出院方账号
        </button>
      </div>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { ADMIN_ROLES } from "@/constants";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore, } from "@/stores/session";
import { useEdgeSwipeBack } from "@/composables/useEdgeSwipeBack";
import AppIcon from "@/components/AppIcon.vue";
import AdminTabbar from "@/components/AdminTabbar.vue";
import BottomSheet from "@/components/BottomSheet.vue";

const router = useRouter();
const session = useSessionStore();
const catalog = useCatalogStore();
const showAccount = ref(false);
useEdgeSwipeBack(router, "/admin");

const hospitalLabel = computed(
  () =>
    catalog.hospitalById(session.adminHospitalId)?.name ||
    (session.isSuperadmin ? "集团企康办 · 全量权限" : "未绑定医院")
);
const roleLabel = computed(
  () => ADMIN_ROLES[session.currentAdmin?.role]?.label || "院方账号"
);
const accountInitials = computed(
  () => session.currentAdmin?.name?.slice(-2) || "院方"
);

function logout() {
  showAccount.value = false;
  session.logoutAdmin();
  router.replace("/admin/login");
}
</script>
