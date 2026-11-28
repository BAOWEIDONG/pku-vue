<template>
  <div class="admin-demand-list">
    <div v-if="session.isSuperadmin" class="admin-scope">
      <label><AppIcon name="building" :size="13" /> 医院范围</label>
      <select :value="scopeHospitalId" @change="pickHospital">
        <option value="">全部医院</option>
        <option v-for="hospital in catalog.activeHospitals" :key="hospital.id" :value="hospital.id">
          {{ hospital.name }}
        </option>
      </select>
    </div>
    <div class="admin-stats admin-stats--three">
      <div class="admin-stat">
        <small>待联系</small>
        <strong>{{ countBy("pending") }}</strong>
        <span>需电话跟进</span>
      </div>
      <div class="admin-stat">
        <small>已联系</small>
        <strong>{{ countBy("contacted") }}</strong>
        <span>沟通中</span>
      </div>
      <div class="admin-stat">
        <small>已匹配</small>
        <strong>{{ matchedCount }}</strong>
        <span>含已生成预约</span>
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
    <div v-if="demands.length" class="admin-record-list">
      <article
        v-for="item in demands"
        :key="item.id"
        class="admin-record"
        @click="router.push(`/admin/demands/${item.id}`)"
      >
        <div class="admin-record__top">
          <span class="status-pill" :class="statusOf(item).cls">{{ statusOf(item).label }}</span>
          <span>{{ formatDateTime(item.createdAt) }}</span>
        </div>
        <h3>{{ item.topic }}</h3>
        <div class="admin-record__tags">
          <span>{{ item.serviceType }}</span>
          <span>{{ item.targetHospitalName }}</span>
          <span>{{ item.participants || "人群待沟通" }}</span>
        </div>
        <div class="admin-record__info">
          <span><AppIcon name="building" :size="12" />{{ item.orgName }}</span>
          <span>
            <AppIcon name="phone" :size="12" />
            <a :href="`tel:${item.contactPhone}`" class="tel-link" @click.stop>
              {{ item.contactPhone }}
            </a>
          </span>
        </div>
        <div class="admin-record__foot">
          <span>
            <AppIcon name="user" :size="12" />
            {{ item.contactNote ? "已电话跟进" : "尚未联系" }}
          </span>
          <span>{{ item.code }} <AppIcon name="chevronRight" :size="12" /></span>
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
import { computed } from "vue";
import { useRouter } from "vue-router";
import { DEMAND_STATUS } from "@/constants";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useAdminScope } from "@/composables/useAdminScope";
import { usePageScroll } from "@/composables/usePageScroll";
import { useSessionState } from "@/composables/useSessionState";
import { formatDateTime } from "@/utils/date";
import AppIcon from "@/components/AppIcon.vue";
import EmptyState from "@/components/EmptyState.vue";

defineOptions({ name: "AdminDemands" });
usePageScroll("AdminDemands");

const router = useRouter();
const booking = useBookingStore();
const catalog = useCatalogStore();
const session = useSessionStore();
const { scopeHospitalId, setScope } = useAdminScope("AdminDemands");
const status = useSessionState("admin.demands.status", "all");
const filters = [
  { id: "all", label: "全部" },
  { id: "pending", label: "待联系" },
  { id: "contacted", label: "已联系" },
  { id: "matched", label: "已匹配" },
  { id: "converted", label: "已生成预约" },
  { id: "cancelled", label: "已取消" },
  { id: "closed", label: "已关闭" }
];
const allDemands = computed(() => {
  const list = booking.adminDemands();
  const scopeId = scopeHospitalId.value;
  if (!scopeId) return list;
  return list.filter((item) => item.targetHospitalId === scopeId);
});
const demands = computed(() =>
  allDemands.value.filter(
    (item) => status.value === "all" || item.status === status.value
  )
);
const matchedCount = computed(
  () =>
    allDemands.value.filter((item) =>
      ["matched", "converted"].includes(item.status)
    ).length
);

function countBy(id) {
  return allDemands.value.filter((item) => item.status === id).length;
}

function pickHospital(event) {
  setScope(event.target.value);
}

function statusOf(item) {
  if (item.convertedAppointmentId) return DEMAND_STATUS.converted;
  return DEMAND_STATUS[item.status] || DEMAND_STATUS.pending;
}
</script>
