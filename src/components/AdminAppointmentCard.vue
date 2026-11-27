<template>
  <article class="record-card admin-appointment-card" @click="open">
    <div class="record-card__head">
      <span class="status-pill" :class="status.cls">{{ status.label }}</span>
      <small>{{ appointment.code }}</small>
    </div>
    <div class="admin-appointment-card__top">
      <div>
        <h3>{{ appointment.activityTheme }}</h3>
        <p class="admin-org">
          <AppIcon name="building" :size="14" />
          <strong>{{ appointment.orgName }}</strong>
          <span>{{ appointment.contactName }}</span>
        </p>
      </div>
      <AppIcon name="chevronRight" :size="18" />
    </div>
    <div class="admin-appointment-card__meta">
      <span><AppIcon name="hospital" :size="13" /><strong>{{ appointment.hospitalName }}</strong></span>
      <span><AppIcon name="user" :size="13" />{{ appointment.doctorName }}</span>
      <span><AppIcon name="calendar" :size="13" />{{ formatDateZh(appointment.date) }}</span>
    </div>
    <div class="record-card__foot">
      <span>
        <AppIcon name="phone" :size="13" />
        <a :href="`tel:${appointment.contactPhone}`" @click.stop>{{ appointment.contactPhone }}</a>
      </span>
      <em v-if="appointment.projectOwner">{{ appointment.projectOwner.name }}</em>
      <em v-else>未接单</em>
    </div>
  </article>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { APPOINTMENT_STATUS } from "@/constants";
import { formatDateZh } from "@/utils/date";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  appointment: { type: Object, required: true }
});
const router = useRouter();
const status = computed(
  () =>
    APPOINTMENT_STATUS[props.appointment.status] ||
    APPOINTMENT_STATUS.pending
);
function open() {
  router.push(`/admin/appointments/${props.appointment.id}`);
}
</script>
