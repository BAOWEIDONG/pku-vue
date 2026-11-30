<template>
  <div v-if="session.hasGlobalAdminScope" class="admin-scope">
    <label>
      <AppIcon name="building" :size="13" />
      {{ label }}
    </label>
    <AppSelect
      :model-value="scopeHospitalId"
      :options="options"
      :placeholder="includeAll ? '全部医院' : '请选择医院'"
      title="选择医院范围"
      variant="scope"
      @change="handleChange"
    />
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useAdminScope } from "@/composables/useAdminScope";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import AppIcon from "@/components/AppIcon.vue";
import AppSelect from "@/components/AppSelect.vue";

const props = defineProps({
  routeName: { type: String, required: true },
  includeAll: { type: Boolean, default: true },
  label: { type: String, default: "医院范围" }
});
const emit = defineEmits(["change"]);
const session = useSessionStore();
const catalog = useCatalogStore();
const { scopeHospitalId, setScope } = useAdminScope(props.routeName);

const options = computed(() => [
  ...(props.includeAll ? [{ value: "", label: "全部医院" }] : []),
  ...catalog.activeHospitals.map((hospital) => ({
    value: hospital.id,
    label: hospital.name
  }))
]);

function handleChange(value) {
  setScope(value);
  emit("change", value);
}
</script>
