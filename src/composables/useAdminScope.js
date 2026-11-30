import { computed } from "vue";
import { useRoute } from "vue-router";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";

/**
 * 超管后台的医院范围按页面独立保存，避免切换预约/号源/专家等页面时互相覆盖。
 */
export function useAdminScope(routeName = "") {
  const route = useRoute();
  const catalog = useCatalogStore();
  const session = useSessionStore();
  const scopeKey = String(routeName || route.name || route.path || "");
  const scopeHospitalId = computed(() => {
    if (!session.hasGlobalAdminScope) return session.adminHospitalId || "";
    return catalog.adminScopeFor(scopeKey);
  });

  function setScope(id) {
    if (session.hasGlobalAdminScope) {
      catalog.setAdminHospitalScope(scopeKey, id || "");
    }
  }

  return { scopeKey, scopeHospitalId, setScope };
}
