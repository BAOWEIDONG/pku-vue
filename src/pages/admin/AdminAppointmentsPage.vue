<template>
  <div class="screen admin-records">
    <PageHeader
      title="预约项目"
      eyebrow="接单 · 方案 · 确认 · 履约"
      subtitle="待接单项目默认展示全部，接单后当前账号自动成为项目负责人"
      :back="false"
    />
    <div class="records-sticky admin-records-sticky">
      <div class="segmented segmented--records">
        <button type="button" :class="{ 'is-active': !onlyMine }" @click="onlyMine = false">
          查看全部
          <span>{{ totalCount }}</span>
        </button>
        <button type="button" :class="{ 'is-active': onlyMine }" @click="onlyMine = true">
          仅看我的
          <span>{{ mineCount }}</span>
        </button>
      </div>
      <div class="filter-scroll filter-scroll--page">
        <button
          v-for="item in filters"
          :key="item.id"
          type="button"
          class="chip"
          :class="{ 'is-active': status === item.id }"
          @click="setStatus(item.id)"
        >
          {{ item.label }}
          <span v-if="countFor(item.id)" class="chip__count">{{ countFor(item.id) }}</span>
        </button>
      </div>
    </div>
    <div v-if="appointments.length" class="record-list section-gutter">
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
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { APPOINTMENT_STATUS } from "@/constants";
import { useBookingStore } from "@/stores/booking";
import { useSessionStore } from "@/stores/session";
import PageHeader from "@/components/PageHeader.vue";
import AdminAppointmentCard from "@/components/AdminAppointmentCard.vue";
import EmptyState from "@/components/EmptyState.vue";

defineOptions({ name: "AdminAppointments" });

const route = useRoute();
const router = useRouter();
const booking = useBookingStore();
const session = useSessionStore();
const onlyMine = ref(route.query.mine === "1");
const status = ref(String(route.query.status || "all"));
const filters = [
  { id: "all", label: "全部" },
  { id: "pending", label: "待接单" },
  { id: "planning", label: "方案制作" },
  { id: "review", label: "待确认" },
  { id: "revision", label: "待修改" },
  { id: "confirmed", label: "已确认" },
  { id: "completed", label: "已完成" }
];
const allForScope = computed(() => booking.adminAppointments());
const appointments = computed(() =>
  allForScope.value.filter((item) => {
    if (status.value !== "all" && item.status !== status.value) return false;
    if (!onlyMine.value) return true;
    if (item.status === "pending") return true;
    return item.projectOwner?.username === session.currentAdmin?.username;
  })
);
const totalCount = computed(() => allForScope.value.length);
const mineCount = computed(
  () =>
    allForScope.value.filter(
      (item) =>
        item.status === "pending" ||
        item.projectOwner?.username === session.currentAdmin?.username
    ).length
);

function countFor(id) {
  return allForScope.value.filter((item) => {
    if (id !== "all" && item.status !== id) return false;
    if (!onlyMine.value) return true;
    if (item.status === "pending") return true;
    return item.projectOwner?.username === session.currentAdmin?.username;
  }).length;
}

function setStatus(value) {
  status.value = value;
}

watch([status, onlyMine], () => {
  const query = {};
  if (status.value !== "all") query.status = status.value;
  if (onlyMine.value) query.mine = "1";
  router.replace({ query });
});
</script>
