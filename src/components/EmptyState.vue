<template>
  <div class="empty-state vue-empty">
    <div class="empty-state__icon">
      <AppIcon :name="icon" :size="28" />
    </div>
    <h3>{{ title }}</h3>
    <p>{{ description }}</p>
    <slot />
  </div>
</template>

<script setup>
import AppIcon from "./AppIcon.vue";

defineProps({
  title: { type: String, default: "暂无内容" },
  description: { type: String, default: "换个筛选条件试试。" },
  icon: { type: String, default: "calendar" }
});
</script>
