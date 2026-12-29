<template>
  <div class="form-field expert-select">
    <span>{{ label }} <em v-if="required">*</em></span>
    <button
      type="button"
      class="expert-select__control"
      :class="{ 'is-open': open }"
      :disabled="disabled"
      aria-haspopup="dialog"
      :aria-expanded="open"
      @click="openSheet"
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

    <Teleport to="body">
      <Transition name="app-select-fade">
        <div v-if="open" class="app-select-backdrop" @click.self="close">
          <section
            ref="sheetRef"
            class="app-select-sheet expert-picker-sheet"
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
                v-model.trim="query"
                type="search"
                placeholder="搜索姓名、科室或职称"
                autocomplete="off"
              />
              <button
                v-if="query"
                type="button"
                aria-label="清空搜索"
                @click="query = ''"
              >
                <AppIcon name="x" :size="11" />
              </button>
            </label>

            <div class="app-select-sheet__list" role="listbox">
              <template v-for="group in visibleGroups" :key="group.key">
                <div
                  v-if="group.label"
                  class="expert-picker-section"
                  role="presentation"
                >
                  <strong>{{ group.label }}</strong>
                  <small v-if="group.description">{{ group.description }}</small>
                </div>
                <button
                  v-for="item in group.experts"
                  :key="item.id"
                  type="button"
                  role="option"
                  :aria-selected="item.id === modelValue"
                  :class="{ 'is-active': item.id === modelValue }"
                  @click="pick(item)"
                >
                  <img
                    class="expert-picker-sheet__avatar"
                    :src="expertThumbUrl(item)"
                    alt=""
                    loading="lazy"
                  />
                  <span class="expert-picker-sheet__copy">
                    <strong>{{ item.name }}</strong>
                    <small>
                      {{ tierMeta(item.tier).short }} ·
                      {{ item.deptTitle || item.dept }}
                      <template v-if="item.hospital"> · {{ item.hospital }}</template>
                    </small>
                  </span>
                  <AppIcon v-if="item.id === modelValue" name="check" :size="14" />
                </button>
              </template>
              <p v-if="!hasFilteredExperts" class="app-select-sheet__empty">
                没有匹配的专家，请调整关键词。
              </p>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import { tierMeta } from "@/utils/coverage";
import { expertThumbUrl } from "@/utils/expert";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/bodyLock";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  modelValue: { type: String, default: "" },
  experts: { type: Array, default: () => [] },
  groups: { type: Array, default: () => [] },
  label: { type: String, default: "专家" },
  placeholder: { type: String, default: "请选择专家" },
  required: Boolean,
  disabled: Boolean
});
const emit = defineEmits(["update:modelValue", "change"]);
const searchInput = ref(null);
const sheetRef = ref(null);
const open = ref(false);
const query = ref("");
let bodyLocked = false;
let touchStartY = 0;
let touchDelta = 0;
let draggingSheet = false;
const selected = computed(() =>
  props.experts.find((item) => item.id === props.modelValue)
);
const visibleGroups = computed(() => {
  const q = query.value.toLowerCase();
  const groups = props.groups.length
    ? props.groups
    : [{ key: "all", label: "", description: "", experts: props.experts }];
  return groups.map((group) => ({
    ...group,
    experts: (group.experts || []).filter((item) => {
      if (!q) return true;
      return `${item.name} ${item.hospital} ${item.dept} ${item.deptTitle} ${item.specialty} ${item.intro} ${tierMeta(item.tier).short}`
        .toLowerCase()
        .includes(q);
    })
  }));
});
const hasFilteredExperts = computed(() =>
  visibleGroups.value.some((group) => group.experts.length)
);

function setBodyLocked(value) {
  if (value === bodyLocked) return;
  bodyLocked = value;
  if (value) lockBodyScroll();
  else unlockBodyScroll();
}

async function openSheet() {
  if (props.disabled) return;
  query.value = "";
  open.value = true;
  setBodyLocked(true);
  await nextTick();
  window.setTimeout(() => searchInput.value?.focus(), 160);
}

function pick(item) {
  emit("update:modelValue", item.id);
  emit("change", item);
  open.value = false;
  query.value = "";
  setBodyLocked(false);
}

function close() {
  if (!open.value) return;
  open.value = false;
  query.value = "";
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
