<template>
  <BottomSheet
    :model-value="modelValue"
    title="切换履约医院"
    eyebrow="附近优先 · 按距离排序"
    subtitle="专家与号源均按当前医院展示"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <div class="hospital-switch-list">
      <button
        v-for="hospital in catalog.activeHospitals"
        :key="hospital.id"
        type="button"
        class="hospital-switch-card"
        :class="{ 'is-active': hospital.id === catalog.currentHospital?.id }"
        @click="select(hospital)"
      >
        <span class="hospital-switch-card__icon">
          <AppIcon name="hospital" :size="21" />
        </span>
        <span class="hospital-switch-card__body">
          <strong>{{ hospital.name }}</strong>
          <small>{{ hospital.city }} · {{ hospital.address }}</small>
        </span>
        <span class="hospital-switch-card__side">
          <em v-if="hospital.distanceKm != null">
            {{ formatDistance(hospital.distanceKm) }}
          </em>
          <i v-if="hospital.id === catalog.currentHospital?.id">
            <AppIcon name="check" :size="16" />
          </i>
        </span>
      </button>
    </div>
  </BottomSheet>
</template>

<script setup>
import { useCatalogStore } from "@/stores/catalog";
import AppIcon from "./AppIcon.vue";
import BottomSheet from "./BottomSheet.vue";

defineProps({ modelValue: Boolean });
const emit = defineEmits(["update:modelValue", "selected"]);
const catalog = useCatalogStore();

function formatDistance(value) {
  if (value == null) return "";
  return value < 1 ? "小于 1km" : `${value.toFixed(1)}km`;
}

function select(hospital) {
  catalog.selectHospital(hospital.id);
  emit("selected", hospital);
  emit("update:modelValue", false);
}
</script>
