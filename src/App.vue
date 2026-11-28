<template>
  <div v-if="routeLoading" class="route-progress" aria-hidden="true"><i></i></div>
  <RouterView />
  <ToastHost />
  <ConfirmHost />
</template>

<script setup>
import ToastHost from "@/components/ToastHost.vue";
import ConfirmHost from "@/components/ConfirmHost.vue";
import { routeLoading } from "@/composables/useNavigationProgress";
</script>
