<template>
  <div class="admin-logs-page">
    <div v-if="session.isSuperadmin" class="admin-scope">
      <label><AppIcon name="building" :size="13" /> 医院范围</label>
      <select :value="scopeHospitalId" @change="pickHospital">
        <option value="">全部医院</option>
        <option v-for="item in catalog.activeHospitals" :key="item.id" :value="item.id">
          {{ item.name }}
        </option>
      </select>
    </div>
    <div class="admin-log-list">
      <article v-for="item in logs" :key="item.id" class="admin-log-item">
        <div class="admin-log-item__head">
          <strong>{{ item.action }}</strong>
          <span>{{ formatDateTime(item.at) }}</span>
        </div>
        <p>{{ item.detail }}</p>
        <small>{{ item.actor?.name || "系统" }} · {{ item.entityId || item.entityType || "" }}</small>
      </article>
    </div>
    <div v-if="!logs.length" class="empty-state">
      <span class="empty-state__icon"><AppIcon name="history" :size="26" /></span>
      <h3>暂无操作日志</h3>
      <p>接单、方案提交、号源与账号变更会自动记录。</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useAdminScope } from "@/composables/useAdminScope";
import { usePageScroll } from "@/composables/usePageScroll";
import { formatDateTime } from "@/utils/date";
import AppIcon from "@/components/AppIcon.vue";

defineOptions({ name: "AdminLogs" });
usePageScroll("AdminLogs");

const booking = useBookingStore();
const catalog = useCatalogStore();
const session = useSessionStore();
const { scopeHospitalId, setScope } = useAdminScope("AdminLogs");
const logs = computed(() => {
  const hospitalId = session.isSuperadmin
    ? scopeHospitalId.value
    : session.adminHospitalId;
  return booking.operationLogs
    .filter((item) => !hospitalId || item.hospitalId === hospitalId)
    .slice(0, 120);
});

function pickHospital(event) {
  setScope(event.target.value);
}
</script>
