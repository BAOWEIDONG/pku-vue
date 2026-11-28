<template>
  <nav class="tabbar" aria-label="主导航">
    <RouterLink
      v-for="item in tabs"
      :key="item.to"
      :to="item.to"
      class="tabbar__item"
      :class="{ 'is-active': isActive(item) }"
      @click="pending = item.to"
    >
      <span class="tabbar__icon">
        <AppIcon :name="item.icon" :size="23" :stroke-width="isActive(item) ? 2.2 : 1.9" />
        <i v-if="item.badge" class="tabbar__badge">{{ item.badge }}</i>
      </span>
      <span>{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useBookingStore } from "@/stores/booking";
import { useSessionStore } from "@/stores/session";
import AppIcon from "./AppIcon.vue";

const route = useRoute();
const booking = useBookingStore();
const session = useSessionStore();
const pending = ref("");

watch(
  () => route.fullPath,
  () => {
    pending.value = "";
  }
);

const tabs = computed(() => {
  const pending = session.isClientLoggedIn
    ? booking.clientAppointments.filter(
        (item) =>
          !["confirmed", "completed", "cancelled"].includes(item.status)
      ).length
    : 0;
  return [
    { label: "首页", icon: "home", to: "/", exact: true },
    { label: "专家", icon: "users", to: "/experts" },
    {
      label: "预约",
      icon: "calendar",
      to: "/appointments",
      badge: pending > 0 ? String(pending) : ""
    },
    { label: "我的", icon: "user", to: "/me" }
  ];
});

function isActive(item) {
  const target = pending.value || route.path;
  if (item.exact) return target === item.to;
  return target === item.to || target.startsWith(`${item.to}/`);
}
</script>
