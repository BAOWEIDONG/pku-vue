<template>
  <div class="screen admin-demand-list">
    <PageHeader
      title="提需池"
      eyebrow="电话沟通 · 协调资源 · 匹配日期"
      subtitle="集团企康办需求仅超级管理员可见"
      :back="false"
    />
    <div class="filter-scroll filter-scroll--page admin-demand-filters">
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
    <div v-if="demands.length" class="record-list section-gutter">
      <article
        v-for="item in demands"
        :key="item.id"
        class="record-card demand-admin-card"
        @click="router.push(`/admin/demands/${item.id}`)"
      >
        <div class="record-card__head">
          <span class="status-pill" :class="statusOf(item).cls">{{ statusOf(item).label }}</span>
          <small>{{ item.code }}</small>
        </div>
        <h3>{{ item.topic }}</h3>
        <p class="admin-org">
          <AppIcon name="building" :size="14" />
          <strong>{{ item.orgName }}</strong>
          <span>{{ item.contactName }}</span>
        </p>
        <div class="demand-admin-card__meta">
          <span><AppIcon name="hospital" :size="13" />{{ item.targetHospitalName }}</span>
          <span>{{ item.serviceType }}</span>
          <span>{{ item.city }}</span>
          <span>{{ item.estimatedPeople }} 人</span>
        </div>
        <div class="record-card__foot">
          <span><AppIcon name="phone" :size="13" />{{ item.contactPhone }}</span>
          <em>{{ item.preferredMonth ? `${item.preferredMonth}月` : "时间待沟通" }}</em>
        </div>
      </article>
    </div>
    <EmptyState
      v-else
      title="暂无提需"
      description="机构在公开号源无法满足需求时会提交提需。"
      icon="briefcase"
    />
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { DEMAND_STATUS } from "@/constants";
import { useBookingStore } from "@/stores/booking";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import EmptyState from "@/components/EmptyState.vue";

defineOptions({ name: "AdminDemands" });

const router = useRouter();
const booking = useBookingStore();
const status = ref("all");
const filters = [
  { id: "all", label: "全部" },
  { id: "pending", label: "待联系" },
  { id: "contacted", label: "已联系" },
  { id: "matched", label: "已匹配" },
  { id: "converted", label: "已生成预约" },
  { id: "closed", label: "已关闭" }
];
const allDemands = computed(() => booking.adminDemands());
const demands = computed(() =>
  allDemands.value.filter(
    (item) => status.value === "all" || item.status === status.value
  )
);

function countFor(id) {
  if (id === "all") return allDemands.value.length;
  return allDemands.value.filter((item) => item.status === id).length;
}

function statusOf(item) {
  if (item.convertedAppointmentId) return DEMAND_STATUS.converted;
  return DEMAND_STATUS[item.status] || DEMAND_STATUS.pending;
}
</script>
