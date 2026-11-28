<template>
  <div ref="root" class="form-field expert-select">
    <span>{{ label }} <em v-if="required">*</em></span>
    <button
      type="button"
      class="expert-select__control"
      :class="{ 'is-open': open }"
      :disabled="disabled"
      @click="toggle"
    >
      <img v-if="selected" :src="expertThumbUrl(selected)" alt="" decoding="async" />
      <AppIcon v-else name="user" :size="15" />
      <span>
        <strong>{{ selected ? selected.name : placeholder }}</strong>
        <small v-if="selected">
          {{ tierMeta(selected.tier).short }} · {{ selected.deptTitle || selected.dept }}
        </small>
      </span>
      <AppIcon name="chevronDown" :size="14" />
    </button>
    <div v-if="open" class="expert-select__menu">
      <div class="expert-select__search">
        <AppIcon name="search" :size="13" />
        <input
          ref="searchInput"
          v-model.trim="query"
          type="search"
          placeholder="搜索姓名、科室或职称"
          autocomplete="off"
        />
        <button v-if="query" type="button" aria-label="清空" @click="query = ''">
          <AppIcon name="x" :size="10" />
        </button>
      </div>
      <div class="expert-select__list">
        <button
          v-for="item in filtered"
          :key="item.id"
          type="button"
          :class="{ 'is-active': item.id === modelValue }"
          @mousedown.prevent
          @click="pick(item)"
        >
          <img :src="expertThumbUrl(item)" alt="" loading="lazy" />
          <span>
            <strong>{{ item.name }}</strong>
            <small>{{ tierMeta(item.tier).short }} · {{ item.deptTitle || item.dept }}</small>
          </span>
          <AppIcon v-if="item.id === modelValue" name="check" :size="13" />
        </button>
        <p v-if="!filtered.length">没有匹配的专家，请调整关键词。</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { tierMeta } from "@/utils/coverage";
import { expertThumbUrl } from "@/utils/expert";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  modelValue: { type: String, default: "" },
  experts: { type: Array, default: () => [] },
  label: { type: String, default: "专家" },
  placeholder: { type: String, default: "请选择专家" },
  required: Boolean,
  disabled: Boolean
});
const emit = defineEmits(["update:modelValue", "change"]);
const root = ref(null);
const searchInput = ref(null);
const open = ref(false);
const query = ref("");
const selected = computed(() =>
  props.experts.find((item) => item.id === props.modelValue)
);
const filtered = computed(() => {
  const q = query.value.toLowerCase();
  if (!q) return props.experts;
  return props.experts.filter((item) =>
    `${item.name} ${item.hospital} ${item.dept} ${item.deptTitle} ${item.specialty} ${item.intro} ${tierMeta(item.tier).short}`
      .toLowerCase()
      .includes(q)
  );
});

async function toggle() {
  if (props.disabled) return;
  open.value = !open.value;
  if (open.value) {
    query.value = "";
    await nextTick();
    searchInput.value?.focus();
  }
}

function pick(item) {
  emit("update:modelValue", item.id);
  emit("change", item);
  open.value = false;
  query.value = "";
}

function onDocumentPointer(event) {
  if (!root.value?.contains(event.target)) {
    open.value = false;
    query.value = "";
  }
}

onMounted(() => document.addEventListener("pointerdown", onDocumentPointer));
onBeforeUnmount(() =>
  document.removeEventListener("pointerdown", onDocumentPointer)
);
</script>
