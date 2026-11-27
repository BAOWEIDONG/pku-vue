<template>
  <Teleport to="body">
    <div class="toast-host" aria-live="polite" aria-atomic="true">
      <TransitionGroup name="toast">
        <div
          v-for="item in ui.toasts"
          :key="item.id"
          class="app-toast"
          :class="`is-${item.type}`"
        >
          <AppIcon
            :name="item.type === 'success' ? 'checkCircle' : item.type === 'error' ? 'alert' : 'info'"
            :size="18"
          />
          <span>{{ item.message }}</span>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup>
import { useUiStore } from "@/stores/ui";
import AppIcon from "./AppIcon.vue";

const ui = useUiStore();
</script>
