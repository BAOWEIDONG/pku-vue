<template>
  <article
    class="record-card"
    role="button"
    tabindex="0"
    @click="open"
    @keydown.enter="open"
  >
    <div class="record-card__top">
      <span class="status-pill" :class="status.cls">{{ status.label }}</span>
      <span class="record-card__date">{{ formatDateZh(appointment.date) }}</span>
    </div>
    <h3>{{ appointment.activityTheme }}</h3>
    <div class="record-card__meta">
      <span>
        <AppIcon name="briefcase" :size="12" />
        {{ appointment.serviceType }}
      </span>
      <span>
        <AppIcon name="users" :size="12" />
        {{ appointment.doctorName || "专家待确认" }}
      </span>
      <span>
        <AppIcon name="building" :size="12" />
        <strong class="hospital-name">
          {{ catalog.hospitalById(appointment.hospitalId)?.short || appointment.hospitalName }}
        </strong>
      </span>
    </div>
    <div class="record-card__assignee">
      <AppIcon name="user" :size="12" />
      <template v-if="appointment.projectOwner">
        项目对接人
        <strong>{{ appointment.projectOwner.name }}</strong>
        ·
        <a :href="`tel:${appointment.projectOwner.phone}`" @click.stop>
          {{ appointment.projectOwner.phone }}
        </a>
      </template>
      <template v-else>{{ status.help }}</template>
    </div>
    <div v-if="appointment.status === 'review'" class="record-card__alert">
      <AppIcon name="alert" :size="13" />
      院方方案待确认，请查看并确认
    </div>
    <div v-else-if="appointment.status === 'revision'" class="record-card__waiting">
      <AppIcon name="clock" :size="13" />
      已提交修改意见，等待院方更新方案
    </div>
    <div v-else-if="appointment.plan" class="record-card__plan">
      <AppIcon name="file" :size="13" />
      院方已填写活动方案
    </div>
    <div v-else class="record-card__waiting">
      <AppIcon name="clock" :size="13" />
      {{ status.help }}
    </div>
    <div class="record-card__foot">
      <span>{{ appointment.code }}</span>
      <span>
        查看详情
        <AppIcon name="chevronRight" :size="12" />
      </span>
    </div>
  </article>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { APPOINTMENT_STATUS } from "@/constants";
import { useCatalogStore } from "@/stores/catalog";
import { formatDateZh } from "@/utils/date";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  appointment: { type: Object, required: true }
});
const router = useRouter();
const catalog = useCatalogStore();
const status = computed(
  () =>
    APPOINTMENT_STATUS[props.appointment.status] ||
    APPOINTMENT_STATUS.pending
);

function open() {
  router.push(`/appointments/${props.appointment.id}`);
}
</script>
