<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="ui.confirmState"
        class="confirm-backdrop"
        @click.self="ui.resolveConfirm(false)"
      >
        <div class="confirm-card">
          <div
            class="confirm-card__icon"
            :class="{ 'is-danger': ui.confirmState.danger }"
          >
            <AppIcon
              :name="ui.confirmState.danger ? 'alert' : 'info'"
              :size="24"
            />
          </div>
          <h3>{{ ui.confirmState.title }}</h3>
          <p>{{ ui.confirmState.message }}</p>
          <div class="confirm-card__actions">
            <button
              type="button"
              class="btn btn--ghost"
              @click="ui.resolveConfirm(false)"
            >
              {{ ui.confirmState.cancelText }}
            </button>
            <button
              type="button"
              class="btn"
              :class="
                ui.confirmState.danger ? 'btn--danger' : 'btn--primary'
              "
              @click="ui.resolveConfirm(true)"
            >
              {{ ui.confirmState.confirmText }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { useUiStore } from "@/stores/ui";
import AppIcon from "./AppIcon.vue";

const ui = useUiStore();
</script>
