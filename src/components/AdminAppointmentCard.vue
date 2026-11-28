<template>
  <article class="admin-record" role="button" tabindex="0" @click="open">
    <div class="admin-record__top">
      <span class="status-pill" :class="status.cls">{{ status.label }}</span>
      <span>{{ formatDateZh(appointment.date) }}</span>
    </div>
    <h3>{{ appointment.activityTheme }}</h3>
    <div class="admin-record__tags">
      <span>{{ appointment.serviceType }}</span>
      <span class="is-hospital">{{ hospitalShort }}</span>
      <span>{{ appointment.doctorName || "待匹配专家" }}</span>
      <span v-if="pushPending" class="is-push">推送待复制</span>
    </div>
    <div class="admin-record__info">
      <span><AppIcon name="building" :size="12" />{{ appointment.orgName }}</span>
      <span><AppIcon name="user" :size="12" />下单人 {{ appointment.contactName || "未填写" }}</span>
      <span>
        <AppIcon name="phone" :size="12" />
        <a :href="`tel:${appointment.contactPhone}`" class="tel-link" @click.stop>
          {{ appointment.contactPhone }}
        </a>
      </span>
    </div>
    <div class="admin-record__foot">
      <span>
        <AppIcon name="user" :size="12" />
        {{ appointment.projectOwner ? `对接人 ${appointment.projectOwner.name}` : "尚未接单" }}
      </span>
      <span>{{ appointment.code }} <AppIcon name="chevronRight" :size="12" /></span>
    </div>
  </article>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { APPOINTMENT_STATUS } from "@/constants";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { formatDateZh } from "@/utils/date";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  appointment: { type: Object, required: true }
});
const router = useRouter();
const booking = useBookingStore();
const catalog = useCatalogStore();
const hospitalShort = computed(
  () =>
    catalog.hospitalById(props.appointment.hospitalId)?.short ||
    props.appointment.hospitalName
);
const status = computed(
  () =>
    APPOINTMENT_STATUS[props.appointment.status] ||
    APPOINTMENT_STATUS.pending
);
const pushPending = computed(
  () =>
    Boolean(props.appointment.plan) &&
    ["review", "revision", "confirmed"].includes(props.appointment.status) &&
    !booking.hasCopied(props.appointment.id)
);
function open() {
  router.push(`/admin/appointments/${props.appointment.id}`);
}
</script>
