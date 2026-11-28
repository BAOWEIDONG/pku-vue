<template>
  <Teleport to="body">
    <Transition name="sheet-fade">
      <div
        v-if="modelValue"
        class="sheet-backdrop vue-sheet-backdrop"
        @mousedown.self="handleBackdrop"
        @touchstart.self="handleBackdropTouch"
      >
        <Transition name="sheet-up" appear>
          <section
            class="sheet vue-sheet"
            :class="{ 'is-compact': compact, 'is-full': full }"
            role="dialog"
            aria-modal="true"
            :aria-label="title"
            @touchstart.passive="onTouchStart"
            @touchmove="onTouchMove"
            @touchend="onTouchEnd"
          >
            <div class="vue-sheet__handle" aria-hidden="true"></div>
            <header class="vue-sheet__head">
              <div>
                <span v-if="eyebrow" class="vue-sheet__eyebrow">{{ eyebrow }}</span>
                <h2>{{ title }}</h2>
                <p v-if="subtitle">{{ subtitle }}</p>
              </div>
              <button
                type="button"
                class="vue-sheet__close"
                aria-label="关闭"
                @click="close"
              >
                <AppIcon name="x" :size="22" />
              </button>
            </header>
            <div class="vue-sheet__body">
              <slot />
            </div>
            <footer v-if="$slots.footer" class="vue-sheet__footer">
              <slot name="footer" />
            </footer>
          </section>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, watch } from "vue";
import AppIcon from "./AppIcon.vue";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/bodyLock";

const props = defineProps({
  modelValue: Boolean,
  title: { type: String, default: "" },
  subtitle: { type: String, default: "" },
  eyebrow: { type: String, default: "" },
  compact: Boolean,
  full: Boolean,
  closeOnBackdrop: { type: Boolean, default: true }
});
const emit = defineEmits(["update:modelValue", "close"]);

let touchStartY = 0;
let touchDelta = 0;
let sheetEl = null;
let draggingBody = false;
let bodyLocked = false;

function close() {
  emit("update:modelValue", false);
  emit("close");
}

function handleBackdrop() {
  if (props.closeOnBackdrop) close();
}

function handleBackdropTouch(event) {
  if (event.target === event.currentTarget && props.closeOnBackdrop) close();
}

function onTouchStart(event) {
  const point = event.touches?.[0];
  if (!point) return;
  touchStartY = point.clientY;
  touchDelta = 0;
  sheetEl = event.currentTarget;
  draggingBody = Boolean(event.target.closest?.(".vue-sheet__body"));
}

function onTouchMove(event) {
  if (!sheetEl) return;
  const point = event.touches?.[0];
  if (!point) return;
  const body = sheetEl.querySelector(".vue-sheet__body");
  if (draggingBody && body && body.scrollTop > 0) return;
  touchDelta = Math.max(0, point.clientY - touchStartY);
  if (touchDelta > 0) {
    sheetEl.style.transform = `translateY(${touchDelta}px)`;
    sheetEl.style.transition = "none";
  }
}

function onTouchEnd() {
  if (!sheetEl) return;
  sheetEl.style.transform = "";
  sheetEl.style.transition = "";
  if (touchDelta > 90) close();
  touchDelta = 0;
  sheetEl = null;
  draggingBody = false;
}

function lockBody(locked) {
  if (locked === bodyLocked) return;
  bodyLocked = locked;
  if (locked) lockBodyScroll();
  else unlockBodyScroll();
}

watch(
  () => props.modelValue,
  (open) => lockBody(open)
);

onBeforeUnmount(() => lockBody(false));
</script>
