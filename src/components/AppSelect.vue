<template>
  <div
    class="app-select"
    :class="[
      `app-select--${variant}`,
      {
        'is-open': open,
        'is-disabled': disabled,
        'has-value': selectedOption
      }
    ]"
  >
    <button
      class="app-select__control"
      type="button"
      :disabled="disabled"
      :aria-label="ariaLabel || title || placeholder"
      aria-haspopup="listbox"
      :aria-expanded="open"
      @click="show"
    >
      <span class="app-select__value" :class="{ 'is-placeholder': !selectedOption }">
        {{ selectedLabel }}
      </span>
      <AppIcon class="app-select__chevron" name="chevronDown" :size="14" />
    </button>

    <Teleport to="body">
      <Transition name="app-select-fade">
        <div v-if="open" class="app-select-backdrop" @click.self="close">
          <section
            ref="sheetRef"
            class="app-select-sheet"
            role="dialog"
            aria-modal="true"
            :aria-label="title || ariaLabel || placeholder"
            @touchstart.passive="onTouchStart"
            @touchmove="onTouchMove"
            @touchend="onTouchEnd"
          >
            <div class="app-select-sheet__grabber"></div>
            <header class="app-select-sheet__head">
              <div>
                <span>请选择</span>
                <h2>{{ title || "选择一项" }}</h2>
              </div>
              <button type="button" aria-label="关闭" @click="close">
                <AppIcon name="x" :size="16" />
              </button>
            </header>

            <label v-if="showSearch" class="app-select-sheet__search">
              <AppIcon name="search" :size="15" />
              <input
                ref="searchInput"
                v-model.trim="keyword"
                type="search"
                :placeholder="searchPlaceholder"
                autocomplete="off"
              />
              <button
                v-if="keyword"
                type="button"
                aria-label="清空搜索"
                @click="keyword = ''"
              >
                <AppIcon name="x" :size="11" />
              </button>
            </label>

            <div class="app-select-sheet__list" role="listbox">
              <button
                v-for="option in visibleOptions"
                :key="String(option.value)"
                type="button"
                role="option"
                :disabled="option.disabled"
                :aria-selected="isSelected(option)"
                :class="{ 'is-active': isSelected(option) }"
                @click="choose(option)"
              >
                <span>
                  <strong>{{ option.label }}</strong>
                  <small v-if="option.description">{{ option.description }}</small>
                </span>
                <AppIcon
                  v-if="isSelected(option)"
                  name="check"
                  :size="15"
                />
              </button>
              <p v-if="!visibleOptions.length" class="app-select-sheet__empty">
                {{ emptyText }}
              </p>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  watch
} from "vue";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/bodyLock";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  modelValue: { type: [String, Number, Boolean], default: "" },
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: "请选择" },
  title: { type: String, default: "" },
  ariaLabel: { type: String, default: "" },
  searchable: { type: Boolean, default: false },
  searchPlaceholder: { type: String, default: "搜索选项" },
  emptyText: { type: String, default: "没有匹配的选项" },
  disabled: { type: Boolean, default: false },
  variant: { type: String, default: "default" }
});

const emit = defineEmits(["update:modelValue", "change", "select"]);
const open = ref(false);
const keyword = ref("");
const searchInput = ref(null);
const sheetRef = ref(null);
let bodyLocked = false;
let touchStartY = 0;
let touchDelta = 0;
let draggingSheet = false;

const normalizedOptions = computed(() =>
  props.options.map((option) => {
    if (option && typeof option === "object") {
      return {
        value: option.value,
        label: String(option.label ?? option.value ?? ""),
        description: String(option.description || option.desc || ""),
        disabled: Boolean(option.disabled)
      };
    }
    return {
      value: option,
      label: String(option ?? ""),
      description: "",
      disabled: false
    };
  })
);

const selectedOption = computed(() =>
  normalizedOptions.value.find((option) => sameValue(option.value, props.modelValue))
);
const selectedLabel = computed(
  () => selectedOption.value?.label || props.placeholder
);
const showSearch = computed(
  () => props.searchable || normalizedOptions.value.length > 12
);
const visibleOptions = computed(() => {
  const query = keyword.value.toLowerCase();
  if (!query) return normalizedOptions.value;
  return normalizedOptions.value.filter((option) =>
    `${option.label} ${option.description}`.toLowerCase().includes(query)
  );
});

function sameValue(left, right) {
  return left === right || String(left) === String(right);
}

function isSelected(option) {
  return sameValue(option.value, props.modelValue);
}

function lockBody(value) {
  if (value === bodyLocked) return;
  bodyLocked = value;
  if (value) lockBodyScroll();
  else unlockBodyScroll();
}

function show() {
  if (props.disabled) return;
  keyword.value = "";
  open.value = true;
  lockBody(true);
  window.addEventListener("keydown", onKeydown);
  nextTick(() => {
    window.setTimeout(() => {
      if (showSearch.value) searchInput.value?.focus();
    }, 160);
  });
}

function close() {
  if (!open.value) return;
  open.value = false;
  lockBody(false);
  window.removeEventListener("keydown", onKeydown);
  if (sheetRef.value) {
    sheetRef.value.style.transform = "";
    sheetRef.value.style.transition = "";
  }
}

function choose(option) {
  if (option.disabled) return;
  emit("update:modelValue", option.value);
  emit("change", option.value);
  emit("select", option);
  close();
}

function onKeydown(event) {
  if (event.key === "Escape") close();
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

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) close();
  }
);

onBeforeUnmount(() => {
  lockBody(false);
  window.removeEventListener("keydown", onKeydown);
});
</script>
