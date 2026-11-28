<template>
  <nav class="tabbar admin-tabbar" aria-label="院方工作台导航">
    <RouterLink
      v-for="item in tabs"
      :key="item.to"
      :to="item.to"
      class="tabbar__item"
      :class="{ 'is-active': isActive(item) }"
    >
      <span class="tabbar__icon">
        <AppIcon :name="item.icon" :size="22" />
        <i v-if="item.count" class="tabbar__badge">{{ item.count }}</i>
      </span>
      <span>{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { useBookingStore } from "@/stores/booking";
import { useSessionStore } from "@/stores/session";
import AppIcon from "./AppIcon.vue";

const route = useRoute();
const booking = useBookingStore();
const session = useSessionStore();

const tabs = computed(() => {
  const orders = booking
    .adminAppointments()
    .filter(
      (item) =>
        !["confirmed", "completed", "cancelled"].includes(item.status)
    ).length;
  const demands = booking.adminDemands({ status: "pending" }).length;
  return [
    { label: "工作台", icon: "chart", to: "/admin" },
    {
      label: "预约",
      icon: "calendar",
      to: "/admin/appointments",
      count: orders || ""
    },
    {
      label: "需求",
      icon: "briefcase",
      to: "/admin/demands",
      count: demands || ""
    },
    { label: "管理", icon: "building", to: "/admin/manage" },
    { label: "我的", icon: "user", to: "/admin/me" }
  ];
});

function isActive(item) {
  if (item.to === "/admin") return route.path === "/admin";
  return route.path === item.to || route.path.startsWith(`${item.to}/`);
}
</script>
