<template>
  <RouterView />
  <ToastHost />
  <ConfirmHost />
</template>

<script setup>
import ToastHost from "@/components/ToastHost.vue";
import ConfirmHost from "@/components/ConfirmHost.vue";
</script>
