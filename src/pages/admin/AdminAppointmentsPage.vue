<template>
  <div class="admin-page">
    <div v-if="session.isSuperadmin" class="admin-scope">
      <label>
        <AppIcon name="building" :size="13" />
        医院范围
      </label>
      <select :value="scopeHospitalId" @change="pickHospital">
        <option value="">全部医院</option>
        <option
          v-for="hospital in catalog.activeHospitals"
          :key="hospital.id"
          :value="hospital.id"
        >
          {{ hospital.name }}
        </option>
      </select>
    </div>

    <div class="admin-stats">
      <div class="admin-stat">
        <small>待接单</small>
        <strong>{{ stats.pending }}</strong>
        <span>需尽快响应</span>
      </div>
      <div class="admin-stat">
        <small>待机构确认</small>
        <strong>{{ stats.review }}</strong>
        <span>方案已提交</span>
      </div>
      <div class="admin-stat">
        <small>已确认</small>
        <strong>{{ stats.confirmed }}</strong>
        <span>等待执行</span>
      </div>
      <div class="admin-stat">
        <small>已完成</small>
        <strong>{{ stats.completed }}</strong>
        <span>历史活动</span>
      </div>
    </div>

    <div class="admin-search">
      <AppIcon name="search" :size="15" />
      <input
        v-model.trim="keyword"
        type="search"
        placeholder="搜索机构、联系人、编号"
      />
    </div>

    <div class="admin-owner-filter">
      <span class="admin-owner-filter__copy">
        <strong><AppIcon name="users" :size="13" /> 项目范围</strong>
        <small>
          {{ onlyMine ? "我的项目 + 全部待接单" : "本院全部运营项目" }}
        </small>
      </span>
      <div class="segmented segmented--admin-owner" role="group" aria-label="项目范围">
        <button
          type="button"
          :class="{ 'is-active': !onlyMine }"
          @click="onlyMine = false"
        >
          查看所有
        </button>
        <button
          type="button"
          :class="{ 'is-active': onlyMine }"
          @click="onlyMine = true"
        >
          仅看我的
        </button>
      </div>
    </div>

    <div class="filter-scroll filter-scroll--admin">
      <button
        v-for="item in filters"
        :key="item.id"
        type="button"
        class="chip"
        :class="{ 'is-active': status === item.id }"
        @click="status = item.id"
      >
        {{ item.label }}
      </button>
    </div>

    <div v-if="appointments.length" class="admin-record-list">
      <AdminAppointmentCard
        v-for="item in appointments"
        :key="item.id"
        :appointment="item"
      />
    </div>
    <EmptyState
      v-else
      title="当前没有预约项目"
      description="新的机构预约提交后会进入待接单列表。"
      icon="calendar"
    />
  </div>
</template>

<script setup>
import { computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useAdminScope } from "@/composables/useAdminScope";
import { usePageScroll } from "@/composables/usePageScroll";
import { useSessionState } from "@/composables/useSessionState";
import AdminAppointmentCard from "@/components/AdminAppointmentCard.vue";
import AppIcon from "@/components/AppIcon.vue";
import EmptyState from "@/components/EmptyState.vue";

defineOptions({ name: "AdminAppointments" });
usePageScroll("AdminAppointments");

const route = useRoute();
const router = useRouter();
const booking = useBookingStore();
const catalog = useCatalogStore();
const session = useSessionStore();
const { scopeHospitalId, setScope } = useAdminScope("AdminAppointments");

const onlyMine = useSessionState(
  "admin.appointments.onlyMine",
  route.query.mine === "1"
);
const status = useSessionState(
  "admin.appointments.status",
  String(route.query.status || "all")
);
const keyword = useSessionState("admin.appointments.keyword", "");
const filters = [
  { id: "all", label: "全部" },
  { id: "pending", label: "待接单" },
  { id: "planning", label: "方案制作" },
  { id: "review", label: "待确认" },
  { id: "revision", label: "待修改" },
  { id: "confirmed", label: "已确认" },
  { id: "completed", label: "已完成" }
];

const allForScope = computed(() => {
  const list = booking.adminAppointments();
  const scopeId = scopeHospitalId.value;
  if (!scopeId) return list;
  return list.filter((item) => item.hospitalId === scopeId);
});

const scoped = computed(() =>
  allForScope.value.filter((item) => {
    if (!onlyMine.value) return true;
    if (item.status === "pending") return true;
    return item.projectOwner?.username === session.currentAdmin?.username;
  })
);

const stats = computed(() => {
  const count = (target) =>
    allForScope.value.filter((item) => item.status === target).length;
  return {
    pending: count("pending"),
    review: count("review") + count("revision"),
    confirmed: count("confirmed"),
    completed: count("completed")
  };
});

const appointments = computed(() => {
  const q = keyword.value.toLowerCase();
  return scoped.value.filter((item) => {
    if (status.value !== "all" && item.status !== status.value) return false;
    if (!q) return true;
    return [
      item.orgName,
      item.contactName,
      item.code,
      item.doctorName,
      item.activityTheme
    ]
      .filter(Boolean)
      .some((text) => String(text).toLowerCase().includes(q));
  });
});

watch(
  () => route.query,
  (query) => {
    if (route.name !== "AdminAppointments") return;
    if (typeof query.status === "string" && query.status) {
      status.value = query.status;
    }
    if (typeof query.mine === "string" && query.mine) {
      onlyMine.value = query.mine === "1";
    }
  },
  { immediate: true }
);

function pickHospital(event) {
  setScope(event.target.value);
}

watch([status, onlyMine], () => {
  const query = {};
  if (status.value !== "all") query.status = status.value;
  if (onlyMine.value) query.mine = "1";
  router.replace({ query });
});
</script>
