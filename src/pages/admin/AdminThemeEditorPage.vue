<template>
  <AdminThemeEditorSheet
    :model-value="true"
    :theme-id="String(route.params.id || '')"
    @update:model-value="goBack"
    @saved="goBack"
  />
</template>

<script setup>
import { useRoute, useRouter } from "vue-router";
import AdminThemeEditorSheet from "@/components/admin/AdminThemeEditorSheet.vue";

const route = useRoute();
const router = useRouter();

function goBack() {
  router.replace("/admin/themes");
}
</script>
