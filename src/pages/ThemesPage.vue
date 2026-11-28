<template>
  <div class="screen themes-screen">
    <PageHeader
      title="时令主题"
      eyebrow="跟着节气做健康"
      subtitle="每月一个时令方向，由院方运营绑定本院专家与履约城市"
      fallback="/"
    />
    <div class="theme-city-strip section-gutter">
      <span><AppIcon name="location" :size="16" /> {{ catalog.currentCity }}</span>
      <button type="button" class="text-link" @click="cityOpen = true">
        切换城市
      </button>
    </div>
    <div class="theme-month-grid section-gutter">
      <RouterLink
        v-for="theme in themes"
        :key="theme.id"
        :to="`/themes/${theme.month}`"
        class="theme-month-card"
        :class="{ 'is-current': theme.month === currentMonth }"
      >
        <img :src="assetUrl(theme.image)" alt="" loading="lazy" />
        <span class="theme-month-card__shade"></span>
        <span class="theme-month-card__month">{{ theme.month }}月</span>
        <span class="theme-month-card__copy">
          <strong>{{ headline(theme) }}</strong>
          <small>{{ availableCount(theme) }} 个当前城市课题</small>
        </span>
        <em v-if="theme.month === currentMonth">本月</em>
      </RouterLink>
    </div>
    <EmptyState
      v-if="!themes.length"
      title="当前城市暂无时令主题"
      description="该医院的本月课题暂未覆盖当前城市，可切换医院或城市查看。"
      icon="sparkles"
    />
    <CityPicker v-model="cityOpen" />
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useCatalogStore } from "@/stores/catalog";
import { usePageScroll } from "@/composables/usePageScroll";
import { currentMonth as getCurrentMonth } from "@/utils/date";
import { assetUrl } from "@/utils/assets";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import CityPicker from "@/components/CityPicker.vue";
import EmptyState from "@/components/EmptyState.vue";

defineOptions({ name: "ThemesPage" });
usePageScroll("Themes");

const catalog = useCatalogStore();
const cityOpen = ref(false);
const currentMonth = getCurrentMonth();
const themes = computed(() =>
  catalog
    .themesForHospital(catalog.currentHospital?.id)
    .filter((theme) => availableCount(theme) > 0)
);

function headline(theme) {
  return String(theme.season || "").replace(/^[（(][^）)]+[）)]\s*/, "");
}

function availableCount(theme) {
  return theme.topics.filter(
    (topic) =>
      topic.active !== false &&
      catalog.themeAvailableInCity(
        theme,
        catalog.currentProvince,
        catalog.currentCity,
        topic
      )
  ).length;
}
</script>
