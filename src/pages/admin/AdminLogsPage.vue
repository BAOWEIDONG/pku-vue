<template>
  <div class="admin-logs-page">
    <AdminHospitalScope route-name="AdminLogs" />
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
import { useSessionStore } from "@/stores/session";
import { useAdminScope } from "@/composables/useAdminScope";
import { usePageScroll } from "@/composables/usePageScroll";
import { formatDateTime } from "@/utils/date";
import AppIcon from "@/components/AppIcon.vue";
import AdminHospitalScope from "@/components/admin/AdminHospitalScope.vue";

defineOptions({ name: "AdminLogs" });
usePageScroll("AdminLogs");

const booking = useBookingStore();
const session = useSessionStore();
const { scopeHospitalId, setScope } = useAdminScope("AdminLogs");
const logs = computed(() => {
  const hospitalIdForScope = session.hasGlobalAdminScope
    ? scopeHospitalId.value
    : session.adminHospitalId;
  return booking.operationLogs
    .filter(
      (item) =>
        !hospitalIdForScope || item.hospitalId === hospitalIdForScope
    )
    .slice(0, 120);
});

</script>
