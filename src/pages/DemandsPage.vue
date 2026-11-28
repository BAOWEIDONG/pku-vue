<template>
  <div class="screen records-screen">
    <PageHeader title="我的提需" eyebrow="院方协调资源" :back="false">
      <template #actions>
        <RouterLink to="/demands/new" class="icon-button"><AppIcon name="plus" :size="20" /></RouterLink>
      </template>
    </PageHeader>
    <div v-if="booking.clientDemands.length" class="record-list section-gutter">
      <article
        v-for="item in booking.clientDemands"
        :key="item.id"
        class="record-card demand-card"
        @click="router.push(`/demands/${item.id}`)"
      >
        <div class="record-card__head">
          <span class="status-pill" :class="statusOf(item).cls">{{ statusOf(item).label }}</span>
          <small>{{ item.code }}</small>
        </div>
        <h3>{{ item.topic }}</h3>
        <p class="demand-card__target"><strong>{{ item.targetHospitalName }}</strong><span>{{ item.serviceType }}</span></p>
        <div class="record-card__foot"><span>{{ item.city }}</span><em>{{ item.preferredDate || (item.preferredMonth ? `${item.preferredMonth}月` : "时间待协调") }}</em></div>
      </article>
    </div>
    <EmptyState v-else title="暂无提需" description="当公开号源无法满足需求时，可提交提需。" />
  </div>
</template>

<script setup>
import { useRouter } from "vue-router";
import { DEMAND_STATUS } from "@/constants";
import { useBookingStore } from "@/stores/booking";
import { usePageScroll } from "@/composables/usePageScroll";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import EmptyState from "@/components/EmptyState.vue";

defineOptions({ name: "DemandsPage" });
usePageScroll("Demands");

const router = useRouter();
const booking = useBookingStore();

function statusOf(item) {
  if (item.convertedAppointmentId) return DEMAND_STATUS.converted;
  return DEMAND_STATUS[item.status] || DEMAND_STATUS.pending;
}
</script>
