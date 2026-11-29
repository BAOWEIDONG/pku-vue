<template>
  <div class="coverage-picker">
    <div class="coverage-picker__chips">
      <span v-for="item in modelValue" :key="item">
        <AppIcon name="location" :size="13" />
        {{ formatLabel(item) }}
        <button type="button" aria-label="移除" @click="remove(item)">
          <AppIcon name="x" :size="12" />
        </button>
      </span>
      <em v-if="!modelValue.length">请至少选择一个可履约属地</em>
    </div>
    <div class="coverage-picker__controls">
      <label class="form-select">
        <AppSelect
          v-model="province"
          :options="provinces"
          placeholder="选择省份"
          title="选择省份"
          variant="plain"
          @change="onProvinceChange"
        />
      </label>
      <label class="form-select">
        <AppSelect
          v-model="city"
          :options="cityOptions"
          placeholder="选择城市"
          title="选择城市"
          variant="plain"
          :disabled="!province"
        />
      </label>
      <button type="button" class="btn btn--soft btn--sm" :disabled="!province || !city" @click="add">
        <AppIcon name="plus" :size="14" /> 添加
      </button>
    </div>
    <div class="coverage-picker__quick">
      <button type="button" class="chip" @click="setNationwide">全国</button>
      <button type="button" class="chip" @click="addProvince">添加当前省（全省）</button>
      <button type="button" class="chip" @click="emit('update:modelValue', [])">清空</button>
      <small>支持多选城市或整个省份；选择全省后，该省所有城市都会匹配。</small>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { getChinaCities } from "@/data/bootstrap";
import AppIcon from "./AppIcon.vue";
import AppSelect from "./AppSelect.vue";

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  defaultProvince: { type: String, default: "" }
});
const emit = defineEmits(["update:modelValue"]);
const data = getChinaCities();
const provinces = Object.keys(data);
const initialProvince = provinces.includes(props.defaultProvince)
  ? props.defaultProvince
  : provinces.find(
      (item) =>
        item === `${props.defaultProvince}市` ||
        item.startsWith(props.defaultProvince.replace(/[省市]$/, ""))
    ) || provinces[0] || "";
const province = ref(initialProvince);
const city = ref(data[province.value]?.[0] || "");
const cities = computed(() => data[province.value] || []);
const cityOptions = computed(() => [
  { value: "__province__", label: `全省（${province.value || "当前省"}）` },
  ...cities.value.map((item) => ({ value: item, label: item }))
]);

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

function formatLabel(value) {
  return provinces.includes(value) ? `${value}（全省）` : value;
}
</script>
