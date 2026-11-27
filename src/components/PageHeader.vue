<template>
  <header class="page-header" :class="{ 'is-sticky': sticky }">
    <button
      v-if="back"
      type="button"
      class="page-header__back"
      aria-label="返回"
      @click="goBack"
    >
      <AppIcon name="chevronLeft" :size="23" />
    </button>
    <div class="page-header__copy">
      <span v-if="eyebrow" class="page-header__eyebrow">{{ eyebrow }}</span>
      <h1>{{ title }}</h1>
      <p v-if="subtitle">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.actions" class="page-header__actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup>
import { useRouter } from "vue-router";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
  eyebrow: { type: String, default: "" },
  back: { type: Boolean, default: true },
  fallback: { type: String, default: "/" },
  sticky: { type: Boolean, default: false }
});
const router = useRouter();

function goBack() {
  const state = window.history.state;
  if (state?.back && state.position > 1) router.back();
  else router.replace(props.fallback);
}
</script>
