import { ref } from "vue";
import { defineStore } from "pinia";
import { uid } from "@/utils/date";

export const useUiStore = defineStore("ui", () => {
  const toasts = ref([]);
  const confirmState = ref(null);

  function toast(message, type = "info", duration = 2400) {
    const id = uid("TOAST");
    toasts.value = [...toasts.value, { id, message, type }];
    window.setTimeout(() => {
      toasts.value = toasts.value.filter((item) => item.id !== id);
    }, duration);
    return id;
  }

  function success(message) {
    return toast(message, "success");
  }

  function error(message) {
    return toast(message, "error", 3200);
  }

  function confirm(options) {
    return new Promise((resolve) => {
      confirmState.value = {
        title: options.title || "请确认",
        message: options.message || "",
        confirmText: options.confirmText || "确认",
        cancelText: options.cancelText || "取消",
        danger: Boolean(options.danger),
        resolve
      };
    });
  }

  function resolveConfirm(value) {
    const resolver = confirmState.value?.resolve;
    confirmState.value = null;
    resolver?.(value);
  }

  return {
    toasts,
    confirmState,
    toast,
    success,
    error,
    confirm,
    resolveConfirm
  };
});
