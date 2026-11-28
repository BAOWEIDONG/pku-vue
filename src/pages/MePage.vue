<template>
  <div v-if="!session.isClientLoggedIn" class="screen">
    <header class="page-head">
      <span class="eyebrow"><i></i> My Account</span>
      <h1>我的</h1>
      <p>登录企业账号，管理预约、提需与企业信息。</p>
    </header>
    <div class="login-required">
      <span class="login-required__icon">
        <AppIcon name="user" :size="28" />
      </span>
      <h2>登录企业账号</h2>
      <p>手机号登录，保持登录状态，下次打开自动进入。</p>
      <RouterLink to="/login" class="btn btn--primary btn--block">
        登录 / 注册
        <AppIcon name="arrowRight" :size="15" />
      </RouterLink>
    </div>
  </div>

  <div v-else class="screen me-screen">
    <header class="page-head page-head--tight">
      <span class="eyebrow"><i></i> My Account</span>
      <h1>我的</h1>
    </header>

    <section v-if="profileIssues.length" class="profile-completion-card">
      <AppIcon name="alert" :size="17" />
      <div>
        <strong>企业资料待完善</strong>
        <p>{{ profileIssues.join("、") }}，完善后便于院方确认方案和生成推送文案。</p>
      </div>
      <RouterLink to="/profile">去完善</RouterLink>
    </section>

    <section class="profile-hero">
      <div class="profile-hero__top">
        <span class="profile-hero__avatar">{{ initial }}</span>
        <div class="profile-hero__person">
          <strong>{{ user.name }}</strong>
          <span>{{ user.orgName }}</span>
          <small>{{ user.orgType }}<template v-if="user.title"> · {{ user.title }}</template></small>
        </div>
        <RouterLink to="/profile" class="profile-hero__edit">
          <AppIcon name="edit" :size="14" />
          {{ profileIssues.length ? "完善" : "编辑" }}
        </RouterLink>
      </div>
      <div class="profile-hero__phone">
        <AppIcon name="phone" :size="15" />
        <a :href="`tel:${user.contactPhone || user.phone || ''}`">
          {{ user.contactPhone || user.phone }}
        </a>
        <span>联系手机</span>
      </div>
    </section>

    <div class="me-stats">
      <button type="button" @click="router.push('/appointments')">
        <strong>{{ appointmentStats.total }}</strong>
        <span>全部预约</span>
        <small>含历史记录</small>
      </button>
      <button
        type="button"
        @click="router.push('/appointments?status=processing')"
      >
        <strong>{{ appointmentStats.processing }}</strong>
        <span>待处理</span>
        <small>待接单 / 待确认</small>
      </button>
      <button type="button" @click="router.push('/appointments?status=confirmed')">
        <strong>{{ appointmentStats.confirmed }}</strong>
        <span>已确认</span>
        <small>等待活动执行</small>
      </button>
    </div>

    <section class="me-menu">
      <RouterLink to="/appointments">
        <span class="me-menu__icon"><AppIcon name="calendar" :size="17" /></span>
        <span>
          <strong>我的预约</strong>
          <small>查看方案、确认预约与对接人</small>
        </span>
        <AppIcon name="chevronRight" :size="15" />
      </RouterLink>
      <RouterLink to="/demands/new">
        <span class="me-menu__icon"><AppIcon name="sparkles" :size="17" /></span>
        <span>
          <strong>专家提需</strong>
          <small>没有合适专家时由院方协助匹配</small>
        </span>
        <AppIcon name="chevronRight" :size="15" />
      </RouterLink>
      <RouterLink to="/profile">
        <span class="me-menu__icon"><AppIcon name="user" :size="17" /></span>
        <span>
          <strong>企业资料</strong>
          <small>姓名、职务、单位与通知邮箱</small>
        </span>
        <AppIcon name="chevronRight" :size="15" />
      </RouterLink>
      <a :href="hospitalPhone ? `tel:${hospitalPhone}` : '#'">
        <span class="me-menu__icon"><AppIcon name="phone" :size="17" /></span>
        <span>
          <strong>医院服务咨询</strong>
          <small>
            {{ catalog.currentHospital?.short || catalog.currentHospital?.name || "当前医院" }}
            · {{ hospitalPhone || "电话待补充" }}
          </small>
        </span>
        <AppIcon name="chevronRight" :size="15" />
      </a>
    </section>

    <button class="btn btn--ghost btn--block me-logout" type="button" @click="logout">
      <AppIcon name="logout" :size="15" />
      退出登录
    </button>
    <p class="source-note">
      登录状态会保存在当前浏览器，下次打开自动进入。演示环境仅生成可复制的推送内容，不会真实发送。
    </p>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { usePageScroll } from "@/composables/usePageScroll";
import AppIcon from "@/components/AppIcon.vue";

defineOptions({ name: "MePage" });
usePageScroll("Me");

const router = useRouter();
const session = useSessionStore();
const booking = useBookingStore();
const catalog = useCatalogStore();
const ui = useUiStore();
const user = computed(() => session.currentUser || {});
const initial = computed(() => String(user.value.name || "企").slice(0, 1));
const appointments = computed(() => booking.clientAppointments);
const appointmentStats = computed(() => {
  const processingStatuses = new Set([
    "pending",
    "planning",
    "review",
    "revision"
  ]);
  return {
    total: appointments.value.length,
    processing: appointments.value.filter((item) =>
      processingStatuses.has(item.status)
    ).length,
    confirmed: appointments.value.filter(
      (item) => item.status === "confirmed"
    ).length
  };
});
const profileIssues = computed(() => {
  const missing = [];
  if (!user.value.name) missing.push("姓名");
  if (!user.value.orgName) missing.push("单位名称");
  if (!user.value.title) missing.push("职务");
  if (!user.value.contactPhone) missing.push("联系方式");
  if (!user.value.email) missing.push("通知邮箱");
  return missing;
});
const hospitalPhone = computed(
  () => catalog.currentHospital?.contactPhone || catalog.currentHospital?.phone || ""
);

async function logout() {
  const confirmed = await ui.confirm({
    title: "退出登录",
    message: "下次使用该手机号登录后，仍会保留您的预约与提需记录。",
    confirmText: "退出",
    danger: true
  });
  if (!confirmed) return;
  session.logoutClient();
  router.replace("/");
}

</script>
