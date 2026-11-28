<template>
  <div class="admin-themes-page">
    <div v-if="session.isSuperadmin" class="admin-scope">
      <label><AppIcon name="building" :size="13" /> 医院范围</label>
      <select :value="hospitalId" @change="onHospitalChange">
        <option value="" disabled>请选择医院</option>
        <option v-for="item in catalog.activeHospitals" :key="item.id" :value="item.id">
          {{ item.name }}
        </option>
      </select>
    </div>

    <div v-if="!hospitalId" class="empty-state">
      <span class="empty-state__icon"><AppIcon name="building" :size="26" /></span>
      <h3>请选择医院</h3>
      <p>超级管理员需先选择医院，再配置该院时令主题。</p>
    </div>

    <template v-else>
    <p class="admin-hint">
      <AppIcon name="leaf" :size="12" />
      {{ hospitalName }} 的 12 个月主题独立生效；机构端仅展示当前城市落在课题履约地内的主题。
    </p>

    <div class="admin-theme-grid">
      <button
        v-for="theme in themes"
        :key="theme.id"
        class="admin-theme-card"
        type="button"
        @click="openEditor(theme.id)"
      >
        <span class="admin-theme-card__media">
          <img :src="assetUrl(theme.image)" :alt="`${theme.month}月时令主题`" loading="lazy" decoding="async" />
          <i>{{ theme.month }}月</i>
        </span>
        <span class="admin-theme-card__body">
          <strong>{{ headline(theme.season) }}</strong>
          <small>{{ theme.focus }}</small>
          <span>
            <em>{{ theme.expertIds?.length || 0 }} 位专家</em>
            <em>{{ coverageSummary(theme) }}</em>
          </span>
        </span>
        <AppIcon name="chevronRight" :size="15" />
      </button>
    </div>
    </template>
    <AdminThemeEditorSheet
      v-model="editorOpen"
      :theme-id="editorThemeId"
      @saved="editorOpen = false"
    />
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useAdminScope } from "@/composables/useAdminScope";
import { usePageScroll } from "@/composables/usePageScroll";
import { assetUrl } from "@/utils/assets";
import AppIcon from "@/components/AppIcon.vue";
import AdminThemeEditorSheet from "@/components/admin/AdminThemeEditorSheet.vue";

defineOptions({ name: "AdminThemes" });
usePageScroll("AdminThemes");

const catalog = useCatalogStore();
const session = useSessionStore();
const { scopeHospitalId: hospitalId, setScope } =
  useAdminScope("AdminThemes");
const themes = computed(() => catalog.themesForHospital(hospitalId.value));
const hospitalName = computed(
  () => catalog.hospitalById(hospitalId.value)?.name || "当前医院"
);
const editorOpen = ref(false);
const editorThemeId = ref("");

function headline(value) {
  return String(value || "").replace(/^[（(][^）)]+[）)]\s*/, "");
}

function coverageSummary(theme) {
  const labels = theme.coverageLabels || [];
  if (!labels.length) return "待配置";
  if (labels.length <= 2) return labels.join(" / ");
  return `${labels.slice(0, 2).join(" / ")} 等 ${labels.length} 地`;
}

function onHospitalChange(event) {
  setScope(event.target.value);
}

function openEditor(id) {
  editorThemeId.value = String(id || "");
  editorOpen.value = true;
}
</script>
