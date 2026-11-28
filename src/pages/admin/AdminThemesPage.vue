<template>
  <div class="admin-themes-page">
    <div v-if="session.isSuperadmin" class="admin-scope">
      <label><AppIcon name="building" :size="13" /> 医院范围</label>
      <select :value="hospitalId" @change="onHospitalChange">
        <option v-for="item in catalog.activeHospitals" :key="item.id" :value="item.id">
          {{ item.name }}
        </option>
      </select>
    </div>

    <p class="admin-hint">
      <AppIcon name="leaf" :size="12" />
      {{ hospitalName }} 的 12 个月主题独立生效；机构端仅展示当前城市落在课题履约地内的主题。
    </p>

    <div class="admin-theme-grid">
      <RouterLink
        v-for="theme in themes"
        :key="theme.id"
        :to="`/admin/themes/${theme.id}`"
        class="admin-theme-card"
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
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { assetUrl } from "@/utils/assets";
import AppIcon from "@/components/AppIcon.vue";

const catalog = useCatalogStore();
const session = useSessionStore();
const hospitalId = ref(
  session.isSuperadmin
    ? catalog.currentHospital?.id || catalog.activeHospitals[0]?.id || ""
    : session.adminHospitalId
);
const themes = computed(() => catalog.themesForHospital(hospitalId.value));
const hospitalName = computed(
  () => catalog.hospitalById(hospitalId.value)?.name || "当前医院"
);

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
  hospitalId.value = event.target.value;
  catalog.setPreference({
    hospitalId: hospitalId.value,
    locationStatus: "manual"
  });
}
</script>
