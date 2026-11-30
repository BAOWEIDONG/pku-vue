<template>
  <div class="screen admin-me-page">
    <PageHeader title="我的账号" eyebrow="院方工作台" :back="false" />
    <section class="admin-me-card section-gutter">
      <span>{{ session.currentAdmin?.name?.slice(-2) }}</span>
      <div>
        <small>{{ roleLabel }}</small>
        <h1>{{ session.currentAdmin?.name }}</h1>
        <p>{{ hospitalLabel }}</p>
      </div>
    </section>
    <section class="detail-card section-gutter">
      <dl class="summary-list">
        <div><dt>登录账号</dt><dd>{{ session.currentAdmin?.username }}</dd></div>
        <div><dt>手机号</dt><dd><a class="tel-link" :href="`tel:${session.currentAdmin?.phone}`">{{ session.currentAdmin?.phone }}</a></dd></div>
        <div><dt>角色权限</dt><dd>{{ roleLabel }}</dd></div>
        <div><dt>数据范围</dt><dd class="is-strong">{{ hospitalLabel }}</dd></div>
      </dl>
    </section>
    <section v-if="currentHospital" class="hospital-contact-card section-gutter">
      <div class="hospital-contact-card__head">
        <span><AppIcon name="hospital" :size="20" /></span>
        <div><small>医院联系电话</small><strong>{{ currentHospital.name }}</strong></div>
      </div>
      <div class="hospital-contact-card__body">
        <p>{{ currentHospital.address }}</p>
        <a :href="`tel:${currentHospital.contactPhone}`"><AppIcon name="phone" :size="16" />{{ currentHospital.contactPhone }}</a>
      </div>
    </section>
    <section class="admin-me-links section-gutter">
      <RouterLink to="/admin/manage"><AppIcon name="settings" :size="18" /><span>运营配置</span><AppIcon name="chevronRight" :size="16" /></RouterLink>
      <RouterLink v-if="session.hasGlobalAdminScope" to="/admin/logs"><AppIcon name="history" :size="18" /><span>操作日志</span><AppIcon name="chevronRight" :size="16" /></RouterLink>
      <button type="button" @click="logout"><AppIcon name="logout" :size="18" /><span>退出院方账号</span></button>
    </section>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { ADMIN_ROLES } from "@/constants";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { usePageScroll } from "@/composables/usePageScroll";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";

defineOptions({ name: "AdminMe" });
usePageScroll("AdminMe");

const router = useRouter();
const session = useSessionStore();
const catalog = useCatalogStore();
const ui = useUiStore();
const roleLabel = computed(
  () => ADMIN_ROLES[session.currentAdmin?.role]?.label || "院方账号"
);
const hospitalLabel = computed(
  () =>
    catalog.hospitalById(session.adminHospitalId)?.name ||
    (session.isAdminViewer
      ? "集团企康办 · 全量只读"
      : session.isSuperadmin
        ? "集团企康办 · 全量权限"
        : "未绑定医院")
);
const currentHospital = computed(() =>
  catalog.hospitalById(session.adminHospitalId)
);

async function logout() {
  const ok = await ui.confirm({
    title: "退出院方账号",
    message: "账号权限与会话状态将被清除，下次需要重新登录。",
    confirmText: "退出",
    danger: true
  });
  if (!ok) return;
  session.logoutAdmin();
  router.replace("/admin/login");
}
</script>
