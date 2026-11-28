<template>
  <div class="screen">
    <template v-if="!session.isClientLoggedIn">
      <header class="page-head">
        <span class="eyebrow"><i></i> My Activities</span>
        <h1>我的预约</h1>
        <p>登录后查看预约进度、院方方案与项目对接人。</p>
      </header>
      <div class="login-required">
        <span class="login-required__icon">
          <AppIcon name="user" :size="28" />
        </span>
        <h2>登录企业账号</h2>
        <p>登录后可提交预约与提需、确认院方方案，并在下次打开时保持登录状态。</p>
        <RouterLink
          class="btn btn--primary btn--block"
          :to="{ path: '/login', query: { redirect: '/appointments' } }"
        >
          登录 / 注册
          <AppIcon name="arrowRight" :size="15" />
        </RouterLink>
      </div>
    </template>

    <template v-else>
    <header class="page-head page-head--row">
      <div>
        <span class="eyebrow"><i></i> My Activities</span>
        <h1>预约与提需</h1>
        <p>{{ appointments.length }} 条预约 · {{ demands.length }} 条提需</p>
      </div>
      <RouterLink to="/booking" class="btn btn--primary btn--sm">
        <AppIcon name="plus" :size="14" />
        新建
      </RouterLink>
    </header>

    <div class="records-sticky">
      <div class="segmented segmented--records">
        <button
          type="button"
          :class="{ 'is-active': tab === 'bookings' }"
          @click="tab = 'bookings'"
        >
          活动预约 <span>{{ appointments.length }}</span>
        </button>
        <button
          type="button"
          :class="{ 'is-active': tab === 'demands' }"
          @click="tab = 'demands'"
        >
          专家提需 <span>{{ demands.length }}</span>
        </button>
      </div>
      <div v-if="tab === 'bookings'" class="filter-scroll filter-scroll--page">
        <button
          v-for="item in filters"
          :key="item.id"
          class="chip"
          :class="{ 'is-active': status === item.id }"
          type="button"
          @click="status = item.id"
        >
          {{ item.label }}
        </button>
      </div>
    </div>

    <template v-if="tab === 'bookings'">
      <div v-if="filteredAppointments.length" class="record-list">
        <AppointmentCard
          v-for="item in filteredAppointments"
          :key="item.id"
          :appointment="item"
        />
      </div>
      <div v-else class="empty-state">
        <span class="empty-state__icon">
          <AppIcon name="calendar" :size="26" />
        </span>
        <h3>{{ appointments.length ? "当前筛选下没有预约" : "还没有活动预约" }}</h3>
        <p>
          {{
            appointments.length
              ? "切换状态查看其他预约。"
              : "从一场贴合企业人群的健康活动开始。"
          }}
        </p>
        <RouterLink v-if="!appointments.length" to="/booking" class="btn btn--primary btn--sm">
          发起活动预约
        </RouterLink>
      </div>
    </template>

    <template v-else>
      <div v-if="demands.length" class="record-list">
        <article
          v-for="item in demands"
          :key="item.id"
          class="record-card"
          role="button"
          tabindex="0"
          @click="router.push(`/demands/${item.id}`)"
          @keydown.enter="router.push(`/demands/${item.id}`)"
        >
          <div class="record-card__top">
            <span class="status-pill" :class="demandStatus(item).cls">
              {{ demandStatus(item).label }}
            </span>
            <span class="record-card__date">
              {{ formatDateZh(String(item.createdAt).slice(0, 10)) }}
            </span>
          </div>
          <h3>{{ item.topic || "专家资源提需" }}</h3>
          <div class="record-card__meta">
            <span>
              <AppIcon name="briefcase" :size="12" />
              {{ item.serviceType }}
            </span>
            <span>
              <AppIcon name="building" :size="12" />
              {{ item.targetHospitalName || "集团企康办" }}
            </span>
            <span>
              <AppIcon name="users" :size="12" />
              {{ item.audience || "待沟通" }}
            </span>
          </div>
          <div class="record-card__assignee">
            <AppIcon name="phone" :size="12" />
            <template v-if="item.assignedStaff">
              {{ item.targetType === "group" ? "集团对接人" : "院方对接人" }}
              <strong>{{ item.assignedStaff.name }}</strong>
              ·
              <a :href="`tel:${item.assignedStaff.phone}`" @click.stop>
                {{ item.assignedStaff.phone }}
              </a>
            </template>
            <template v-else>
              提交后由{{ item.targetType === "group" ? "集团企康办管理员" : "医院运营" }}电话联系
            </template>
          </div>
          <div class="record-card__foot">
            <span>{{ item.code }}</span>
            <span>
              查看详情
              <AppIcon name="chevronRight" :size="12" />
            </span>
          </div>
        </article>
      </div>
      <div v-else class="empty-state">
        <span class="empty-state__icon">
          <AppIcon name="sparkles" :size="26" />
        </span>
        <h3>还没有专家提需</h3>
        <p>找不到合适的专家时，提交活动需求，由医院运营电话沟通匹配。</p>
        <RouterLink to="/demands/new" class="btn btn--primary btn--sm">
          发起提需
        </RouterLink>
      </div>
    </template>
    </template>
  </div>
</template>

<script setup>
import { computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { DEMAND_STATUS } from "@/constants";
import { useBookingStore } from "@/stores/booking";
import { useSessionStore } from "@/stores/session";
import { formatDateZh } from "@/utils/date";
import { usePageScroll } from "@/composables/usePageScroll";
import { useSessionState } from "@/composables/useSessionState";
import AppIcon from "@/components/AppIcon.vue";
import AppointmentCard from "@/components/AppointmentCard.vue";

defineOptions({ name: "AppointmentsPage" });
usePageScroll("Appointments");

const router = useRouter();
const route = useRoute();
const booking = useBookingStore();
const session = useSessionStore();
const tab = useSessionState("appointments.tab", "bookings");
const status = useSessionState(
  "appointments.status",
  typeof route.query.status === "string" ? route.query.status : "all"
);
const appointments = computed(() => booking.clientAppointments);
const demands = computed(() => booking.clientDemands);
const filters = [
  { id: "all", label: "全部" },
  { id: "processing", label: "待处理" },
  { id: "pending", label: "待接单" },
  { id: "planning", label: "方案制作" },
  { id: "review", label: "待确认" },
  { id: "revision", label: "待修改" },
  { id: "confirmed", label: "已确认" },
  { id: "completed", label: "已完成" }
];
const processingStatuses = new Set([
  "pending",
  "planning",
  "review",
  "revision"
]);
const filteredAppointments = computed(() =>
  appointments.value.filter(
    (item) =>
      status.value === "all" ||
      (status.value === "processing"
        ? processingStatuses.has(item.status)
        : item.status === status.value)
  )
);

watch(
  () => route.query.status,
  (value) => {
    if (route.name !== "Appointments") return;
    if (typeof value === "string" && value) status.value = value;
  }
);

function demandStatus(item) {
  if (item.convertedAppointmentId && item.status === "matched") {
    return DEMAND_STATUS.converted;
  }
  return DEMAND_STATUS[item.status] || DEMAND_STATUS.pending;
}
</script>
