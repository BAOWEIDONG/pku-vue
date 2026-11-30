<template>
  <div class="form-field org-picker">
    <span>{{ label }} <em v-if="required">*</em></span>
    <div
      class="org-picker__control"
      :class="{ 'is-open': open, 'is-empty': !modelValue }"
      role="button"
      tabindex="0"
      aria-haspopup="dialog"
      :aria-expanded="open"
      @click="openSheet"
      @keydown.enter.prevent="openSheet"
      @keydown.space.prevent="openSheet"
    >
      <AppIcon name="search" :size="14" />
      <span class="org-picker__value" :class="{ 'is-placeholder': !modelValue }">
        {{ modelValue || placeholder }}
      </span>
      <button
        v-if="modelValue && !disabled"
        type="button"
        class="org-picker__clear"
        aria-label="清空机构"
        @click.stop="clear"
      >
        <AppIcon name="x" :size="11" />
      </button>
      <AppIcon name="chevronDown" :size="14" />
    </div>
    <small v-if="hint" class="org-picker__hint">{{ hint }}</small>

    <Teleport to="body">
      <Transition name="app-select-fade">
        <div v-if="open" class="app-select-backdrop" @click.self="close">
          <section
            ref="sheetRef"
            class="app-select-sheet org-picker-sheet"
            role="dialog"
            aria-modal="true"
            :aria-label="label"
            @touchstart.passive="onTouchStart"
            @touchmove="onTouchMove"
            @touchend="onTouchEnd"
          >
            <div class="app-select-sheet__grabber"></div>
            <header class="app-select-sheet__head">
              <div>
                <span>请选择</span>
                <h2>{{ label }}</h2>
              </div>
              <button type="button" aria-label="关闭" @click="close">
                <AppIcon name="x" :size="16" />
              </button>
            </header>

            <label class="app-select-sheet__search">
              <AppIcon name="search" :size="15" />
              <input
                ref="searchInput"
                v-model.trim="searchText"
                type="search"
                placeholder="搜索机构全称或简称"
                autocomplete="off"
              />
              <button
                v-if="searchText"
                type="button"
                aria-label="清空搜索"
                @click="searchText = ''"
              >
                <AppIcon name="x" :size="11" />
              </button>
            </label>

            <div class="app-select-sheet__list" role="listbox">
              <button
                v-for="item in options"
                :key="item.id"
                type="button"
                role="option"
                :aria-selected="item.name === modelValue"
                :class="{ 'is-active': item.name === modelValue }"
                @click="choose(item.name)"
              >
                <span>
                  <strong>{{ item.name }}</strong>
                  <small>
                    {{ item.type }}
                    <template v-if="item.region"> · {{ item.region }}</template>
                  </small>
                </span>
                <AppIcon v-if="item.name === modelValue" name="check" :size="14" />
              </button>
              <button
                v-if="allowCustom && searchText && !options.length"
                type="button"
                class="org-picker-sheet__custom"
                @click="choose(searchText)"
              >
                <span>
                  <strong>使用「{{ searchText }}」</strong>
                  <small>机构字典中暂无，确认后按自定义机构使用</small>
                </span>
                <AppIcon name="plus" :size="14" />
              </button>
              <p
                v-if="!options.length && !(allowCustom && searchText)"
                class="app-select-sheet__empty"
              >
                没有匹配的机构，请联系平台管理员在「机构字典」中新增。
              </p>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { useOrganizationStore } from "@/stores/organizations";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/bodyLock";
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
const searchInput = ref(null);
const sheetRef = ref(null);
const open = ref(false);
const searchText = ref("");
let bodyLocked = false;
let touchStartY = 0;
let touchDelta = 0;
let draggingSheet = false;
const options = computed(() => store.search(searchText.value));

watch(
  () => props.modelValue,
  () => {
    if (!open.value) searchText.value = "";
  }
);

function setBodyLocked(value) {
  if (value === bodyLocked) return;
  bodyLocked = value;
  if (value) lockBodyScroll();
  else unlockBodyScroll();
}

async function openSheet() {
  if (props.disabled) return;
  searchText.value = "";
  open.value = true;
  setBodyLocked(true);
  await nextTick();
  window.setTimeout(() => searchInput.value?.focus(), 160);
}

function choose(name) {
  emit("update:modelValue", name);
  emit("change", name);
  searchText.value = "";
  open.value = false;
  setBodyLocked(false);
}

function clear() {
  emit("update:modelValue", "");
  emit("change", "");
  searchText.value = "";
}

function close() {
  if (!open.value) return;
  open.value = false;
  searchText.value = "";
  setBodyLocked(false);
  if (sheetRef.value) {
    sheetRef.value.style.transform = "";
    sheetRef.value.style.transition = "";
  }
}

function onTouchStart(event) {
  const point = event.touches?.[0];
  if (!point) return;
  touchStartY = point.clientY;
  touchDelta = 0;
  draggingSheet = true;
}

function onTouchMove(event) {
  if (!draggingSheet || !sheetRef.value) return;
  const point = event.touches?.[0];
  if (!point) return;
  const list = sheetRef.value.querySelector(".app-select-sheet__list");
  if (list && list.scrollTop > 0) return;
  touchDelta = Math.max(0, point.clientY - touchStartY);
  if (touchDelta > 0) {
    sheetRef.value.style.transform = `translateY(${touchDelta}px)`;
    sheetRef.value.style.transition = "none";
  }
}

function onTouchEnd() {
  if (!draggingSheet) return;
  draggingSheet = false;
  const shouldClose = touchDelta > 88;
  if (sheetRef.value) {
    sheetRef.value.style.transform = "";
    sheetRef.value.style.transition = "";
  }
  touchDelta = 0;
  if (shouldClose) close();
}

onBeforeUnmount(() => setBodyLocked(false));
</script>
