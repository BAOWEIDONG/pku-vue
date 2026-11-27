<template>
  <div class="coverage-picker">
    <div class="coverage-picker__chips">
      <span v-for="item in modelValue" :key="item">
        <AppIcon name="location" :size="13" />
        {{ item }}
        <button type="button" aria-label="移除" @click="remove(item)">
          <AppIcon name="x" :size="12" />
        </button>
      </span>
      <em v-if="!modelValue.length">请至少选择一个可履约属地</em>
    </div>
    <div class="coverage-picker__controls">
      <label class="form-select">
        <select v-model="province" @change="onProvinceChange">
          <option value="" disabled>选择省份</option>
          <option v-for="item in provinces" :key="item" :value="item">{{ item }}</option>
        </select>
        <AppIcon name="chevronDown" :size="14" />
      </label>
      <label class="form-select">
        <select v-model="city" :disabled="!province">
          <option value="" disabled>选择城市</option>
          <option value="__province__">全省 / 直辖市</option>
          <option v-for="item in cities" :key="item" :value="item">{{ item }}</option>
        </select>
        <AppIcon name="chevronDown" :size="14" />
      </label>
      <button type="button" class="btn btn--soft btn--sm" :disabled="!province || !city" @click="add">
        <AppIcon name="plus" :size="14" /> 添加
      </button>
    </div>
    <div class="coverage-picker__quick">
      <button type="button" class="chip" @click="setNationwide">全国</button>
      <button type="button" class="chip" @click="addProvince">当前省</button>
      <small>履约地支持多选，专家展示与预约会严格按城市匹配。</small>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { getChinaCities } from "@/data/bootstrap";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  modelValue: { type: Array, default: () => [] }
});
const emit = defineEmits(["update:modelValue"]);
const data = getChinaCities();
const provinces = Object.keys(data);
const province = ref(provinces[0] || "");
const city = ref(data[province.value]?.[0] || "");
const cities = computed(() => data[province.value] || []);

function onProvinceChange() {
  city.value = cities.value[0] || "";
}

function add() {
  if (!province.value || !city.value) return;
  const label =
    city.value === "__province__" ? province.value : city.value;
  const next = [...new Set([...props.modelValue, label])];
  emit("update:modelValue", next);
}

function addProvince() {
  if (!province.value) return;
  emit("update:modelValue", [
    ...new Set([...props.modelValue, province.value])
  ]);
}

function setNationwide() {
  emit("update:modelValue", ["全国"]);
}

function remove(value) {
  emit(
    "update:modelValue",
    props.modelValue.filter((item) => item !== value)
  );
}
</script>
