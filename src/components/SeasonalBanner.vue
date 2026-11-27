<template>
  <button type="button" class="season-banner vue-season-banner" @click="openTheme">
    <img :src="assetUrl(theme?.image || seasonalImage)" alt="" />
    <span class="vue-season-banner__shade"></span>
    <span class="vue-season-banner__content">
      <span class="vue-season-banner__eyebrow">
        <i>{{ month }}月</i>
        <em>{{ hospitalName }} · 本月时令主题</em>
      </span>
      <strong>{{ headline }}</strong>
      <small>{{ theme?.focus || seasonal?.focus }}</small>
      <span class="vue-season-banner__topic">
        <b>{{ topics.length }} 个</b> 本月在库课题
        <i>查看主题</i>
        <AppIcon name="arrowRight" :size="14" />
      </span>
    </span>
  </button>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { useCatalogStore } from "@/stores/catalog";
import { assetUrl } from "@/utils/assets";
import { currentMonth as getCurrentMonth } from "@/utils/date";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  hospitalId: { type: String, default: "" },
  month: { type: Number, default: 0 }
});
const router = useRouter();
const catalog = useCatalogStore();
const month = computed(() => props.month || getCurrentMonth());
const hospitalId = computed(() => props.hospitalId || catalog.currentHospital?.id);
const hospitalName = computed(
  () => catalog.hospitalById(hospitalId.value)?.short || "当前医院"
);
const seasonal = computed(
  () =>
    catalog.seasonal.find((item) => Number(item.month) === month.value) ||
    catalog.seasonal[0]
);
const theme = computed(() =>
  catalog.themeFor(
    hospitalId.value,
    month.value
  )
);
const headline = computed(() => {
  const value = theme.value?.season || seasonal.value?.season || "";
  return value.replace(/^[（(][^）)]+[）)]\s*/, "");
});
const seasonalImage = computed(
  () => `assets/themes/theme-${String(month.value).padStart(2, "0")}.jpg`
);
const topics = computed(() => {
  if (!theme.value) return [];
  return theme.value.topics.filter(
    (topic) =>
      topic.active !== false &&
      catalog.themeAvailableInCity(
        theme.value,
        catalog.currentProvince,
        catalog.currentCity,
        topic
      )
  );
});

function openTheme() {
  router.push(`/themes/${month.value}`);
}
</script>
