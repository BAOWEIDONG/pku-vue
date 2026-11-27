<template>
  <div class="screen records-screen">
    <PageHeader
      title="我的预约"
      eyebrow="活动项目全流程"
      subtitle="从提交、接单、方案确认到活动完成"
      :back="false"
    >
      <template #actions>
        <RouterLink to="/booking" class="icon-button">
          <AppIcon name="plus" :size="20" />
        </RouterLink>
      </template>
    </PageHeader>
    <div class="records-sticky">
      <div class="segmented segmented--records">
        <button
          type="button"
          :class="{ 'is-active': tab === 'bookings' }"
          @click="tab = 'bookings'"
        >
          活动预约
          <span>{{ booking.clientAppointments.length }}</span>
        </button>
        <button
          type="button"
          :class="{ 'is-active': tab === 'demands' }"
          @click="tab = 'demands'"
        >
          提需记录
          <span>{{ booking.clientDemands.length }}</span>
        </button>
      </div>
      <div v-if="tab === 'bookings'" class="filter-scroll filter-scroll--page">
        <button
          v-for="item in filters"
          :key="item.id"
          type="button"
          class="chip"
          :class="{ 'is-active': status === item.id }"
          @click="status = item.id"
        >
          {{ item.label }}
          <span v-if="countFor(item.id)" class="chip__count">{{ countFor(item.id) }}</span>
        </button>
      </div>
    </div>

    <template v-if="tab === 'bookings'">
      <div v-if="appointments.length" class="record-list section-gutter">
        <AppointmentCard
          v-for="item in appointments"
          :key="item.id"
          :appointment="item"
        />
      </div>
      <EmptyState
        v-else
        title="暂无活动预约"
        description="从专家库或首页发起活动预约，院方项目组会在接单后联系您。"
        icon="calendar"
      >
        <RouterLink to="/booking" class="btn btn--primary btn--sm">发起预约</RouterLink>
      </EmptyState>
    </template>
    <template v-else>
      <div v-if="booking.clientDemands.length" class="record-list section-gutter">
        <article
          v-for="item in booking.clientDemands"
          :key="item.id"
          class="record-card demand-card"
          role="button"
          tabindex="0"
          @click="router.push(`/demands/${item.id}`)"
        >
          <div class="record-card__head">
            <span class="status-pill" :class="demandStatus(item).cls">
              {{ demandStatus(item).label }}
            </span>
            <small>{{ item.code }}</small>
          </div>
          <h3>{{ item.topic }}</h3>
          <p class="demand-card__target">
            <AppIcon name="hospital" :size="14" />
            <strong>{{ item.targetHospitalName }}</strong>
            <span>{{ item.serviceType }}</span>
          </p>
          <div class="record-card__foot">
            <span>{{ item.city }} · 预计 {{ item.estimatedPeople }} 人</span>
            <em>{{ item.preferredDate || `${item.preferredMonth}月` }}</em>
          </div>
        </article>
      </div>
      <EmptyState
        v-else
        title="暂无提需记录"
        description="没有合适的公开专家或日期时，可以发起提需由院方协调。"
        icon="briefcase"
      >
        <RouterLink to="/demands/new" class="btn btn--primary btn--sm">发起提需</RouterLink>
      </EmptyState>
    </template>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import {
  APPOINTMENT_STATUS,
  DEMAND_STATUS
} from "@/constants";
import { useBookingStore } from "@/stores/booking";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import AppointmentCard from "@/components/AppointmentCard.vue";
import EmptyState from "@/components/EmptyState.vue";

defineOptions({ name: "AppointmentsPage" });

const router = useRouter();
const booking = useBookingStore();
const tab = ref("bookings");
const status = ref("all");
const filters = [
  { id: "all", label: "全部" },
  ...Object.entries(APPOINTMENT_STATUS)
    .filter(([id]) => id !== "cancelled")
    .map(([id, meta]) => ({ id, label: meta.label }))
];
const appointments = computed(() =>
  booking.clientAppointments.filter(
    (item) => status.value === "all" || item.status === status.value
  )
);

function countFor(id) {
  if (id === "all") return booking.clientAppointments.length;
  return booking.clientAppointments.filter((item) => item.status === id).length;
}

function demandStatus(item) {
  if (item.convertedAppointmentId && item.status === "matched") {
    return DEMAND_STATUS.converted;
  }
  return DEMAND_STATUS[item.status] || DEMAND_STATUS.pending;
}
</script>
