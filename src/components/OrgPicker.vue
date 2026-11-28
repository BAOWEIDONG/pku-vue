<template>
  <div ref="root" class="form-field org-picker">
    <span>{{ label }} <em v-if="required">*</em></span>
    <div class="org-picker__control" :class="{ 'is-open': open, 'is-empty': !modelValue }">
      <AppIcon name="search" :size="14" />
      <input
        :value="displayText"
        type="search"
        autocomplete="off"
        :placeholder="placeholder"
        :disabled="disabled"
        @focus="onFocus"
        @input="onInput"
        @keydown.esc="close"
      />
      <button
        v-if="modelValue && !disabled"
        type="button"
        class="org-picker__clear"
        aria-label="清空机构"
        @mousedown.prevent
        @click="clear"
      >
        <AppIcon name="x" :size="11" />
      </button>
      <AppIcon name="chevronDown" :size="14" />
    </div>
    <div v-if="open" class="org-picker__menu">
      <button
        v-for="item in options"
        :key="item.id"
        type="button"
        :class="{ 'is-active': item.name === modelValue }"
        @mousedown.prevent
        @click="choose(item.name)"
      >
        <span>
          <strong>{{ item.name }}</strong>
          <small>{{ item.type }}<template v-if="item.region"> · {{ item.region }}</template></small>
        </span>
        <AppIcon v-if="item.name === modelValue" name="check" :size="13" />
      </button>
      <button
        v-if="allowCustom && searchText && !options.length"
        type="button"
        class="org-picker__custom"
        @mousedown.prevent
        @click="choose(searchText)"
      >
        <span>
          <strong>使用「{{ searchText }}」</strong>
          <small>机构字典中暂无，确认后按自定义机构使用</small>
        </span>
        <AppIcon name="plus" :size="13" />
      </button>
      <p v-if="!options.length && !(allowCustom && searchText)" class="org-picker__empty">
        没有匹配的机构，请联系平台管理员在「机构字典」中新增。
      </p>
    </div>
    <small v-if="hint" class="org-picker__hint">{{ hint }}</small>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useOrganizationStore } from "@/stores/organizations";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  modelValue: { type: String, default: "" },
  label: { type: String, default: "机构名称" },
  required: { type: Boolean, default: false },
  disabled: Boolean,
  placeholder: { type: String, default: "搜索机构全称或简称" },
  allowCustom: Boolean,
  hint: { type: String, default: "支持模糊搜索，机构不在列表时请联系平台管理员维护机构字典。" }
});
const emit = defineEmits(["update:modelValue", "change"]);
const store = useOrganizationStore();
const root = ref(null);
const open = ref(false);
const searchText = ref("");
const options = computed(() => store.search(searchText.value));
const displayText = computed(() =>
  open.value ? searchText.value : props.modelValue || ""
);

watch(
  () => props.modelValue,
  () => {
    if (!open.value) searchText.value = "";
  }
);

function onFocus() {
  if (props.disabled) return;
  open.value = true;
  searchText.value = "";
}

function onInput(event) {
  const value = event.target.value;
  searchText.value = value;
  open.value = true;
}

function choose(name) {
  emit("update:modelValue", name);
  emit("change", name);
  searchText.value = "";
  open.value = false;
}

function clear() {
  emit("update:modelValue", "");
  emit("change", "");
  searchText.value = "";
}

function close() {
  open.value = false;
  searchText.value = "";
}

function onDocumentPointer(event) {
  if (!root.value?.contains(event.target)) close();
}

onMounted(() => document.addEventListener("pointerdown", onDocumentPointer));
onBeforeUnmount(() =>
  document.removeEventListener("pointerdown", onDocumentPointer)
);
</script>
