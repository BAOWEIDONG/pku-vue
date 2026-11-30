import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { DEFAULT_ORGANIZATIONS, STORAGE_KEYS } from "@/constants";
import { readStorage, writeStorage } from "@/repositories/storage";
import { uid } from "@/utils/date";
import { useSessionStore } from "./session";

export const useOrganizationStore = defineStore("organizations", () => {
  const seeded = readStorage(STORAGE_KEYS.organizations, null);
  const organizations = ref(
    Array.isArray(seeded) && seeded.length
      ? seeded
      : DEFAULT_ORGANIZATIONS.map((item) => ({ ...item }))
  );

  const activeOrganizations = computed(() =>
    organizations.value
      .filter((item) => item.active !== false)
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"))
  );

  function persist() {
    writeStorage(STORAGE_KEYS.organizations, organizations.value);
  }

  function search(keyword, limit = 40) {
    const q = String(keyword || "").trim().toLowerCase();
    const source = activeOrganizations.value;
    const list = q
      ? source.filter((item) =>
          `${item.name} ${item.type || ""} ${item.region || ""}`
            .toLowerCase()
            .includes(q)
        )
      : source;
    return list.slice(0, limit);
  }

  function byName(name) {
    const text = String(name || "").trim();
    if (!text) return null;
    return (
      organizations.value.find((item) => item.name === text) ||
      organizations.value.find(
        (item) =>
          item.name.includes(text) ||
          text.includes(item.name)
      ) ||
      null
    );
  }

  function save(draft) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能维护机构字典。"
      };
    }
    const name = String(draft.name || "").trim();
    if (!name) return { ok: false, message: "请填写机构名称。" };
    const duplicate = organizations.value.find(
      (item) =>
        item.name === name &&
        item.id !== draft.id
    );
    if (duplicate) {
      return { ok: false, message: "该机构已存在，请勿重复添加。" };
    }
    const existing = draft.id
      ? organizations.value.find((item) => item.id === draft.id)
      : null;
    const next = {
      ...existing,
      ...draft,
      id: existing?.id || uid("ORG"),
      name,
      type: draft.type || existing?.type || "企业",
      region: draft.region || existing?.region || "",
      active: draft.active !== false,
      updatedAt: new Date().toISOString(),
      createdAt: existing?.createdAt || new Date().toISOString()
    };
    if (existing) {
      organizations.value = organizations.value.map((item) =>
        item.id === next.id ? next : item
      );
    } else {
      organizations.value = [next, ...organizations.value];
    }
    persist();
    return { ok: true, organization: next };
  }

  function remove(id) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) return false;
    organizations.value = organizations.value.filter((item) => item.id !== id);
    persist();
    return true;
  }

  return {
    organizations,
    activeOrganizations,
    search,
    byName,
    save,
    remove
  };
});
