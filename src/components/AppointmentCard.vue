<template>
  <article
    class="record-card appointment-card"
    role="button"
    tabindex="0"
    @click="open"
    @keydown.enter="open"
  >
    <div class="record-card__head">
      <span class="status-pill" :class="status.cls">{{ status.label }}</span>
      <small>{{ formatDateTime(appointment.createdAt) }}</small>
    </div>
    <div class="appointment-card__main">
      <div class="appointment-card__date">
        <strong>{{ dateParts.day }}</strong>
        <span>{{ dateParts.month }}月</span>
        <small>{{ dateParts.week }}</small>
      </div>
      <div class="appointment-card__copy">
        <h3>{{ appointment.activityTheme }}</h3>
        <p>
          <AppIcon name="hospital" :size="14" />
          <strong>{{ appointment.hospitalName }}</strong>
        </p>
        <p>
          <AppIcon name="user" :size="14" />
          {{ appointment.doctorName }} · {{ tierMeta(appointment.tier).short }}
          <span>{{ appointment.serviceType }}</span>
        </p>
      </div>
      <AppIcon name="chevronRight" :size="18" />
    </div>
    <div class="record-card__foot">
      <span v-if="appointment.projectOwner">
        <AppIcon name="user" :size="13" />
        项目对接人：{{ appointment.projectOwner.name }}
      </span>
      <span v-else>
        <AppIcon name="clock" :size="13" />
        待院方接单
      </span>
      <em>{{ appointment.code }}</em>
    </div>
    <div v-if="appointment.status === 'review'" class="record-card__notice">
      院方方案已更新，请查看并确认
    </div>
  </article>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { APPOINTMENT_STATUS } from "@/constants";
import { formatDateTime } from "@/utils/date";
import { tierMeta } from "@/utils/coverage";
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
const dateParts = computed(() => {
  const date = new Date(`${props.appointment.date}T00:00:00`);
  return {
    day: date.getDate(),
    month: date.getMonth() + 1,
    week: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][
      date.getDay()
    ]
  };
});

function open() {
  router.push(`/appointments/${props.appointment.id}`);
}
</script>
