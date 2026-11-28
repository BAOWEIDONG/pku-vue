<template>
  <AdminExpertEditorSheet
    :model-value="true"
    :expert-id="String(route.params.id || '')"
    @update:model-value="goBack"
    @saved="goBack"
  />
</template>

<script setup>
import { useRoute, useRouter } from "vue-router";
import AdminExpertEditorSheet from "@/components/admin/AdminExpertEditorSheet.vue";

const route = useRoute();
const router = useRouter();

function goBack() {
  router.replace("/admin/experts");
}
</script>
