<template>
  <section
    v-if="topics.length"
    class="season-banner season-banner--media season-banner--art"
    :class="`season-tone--${seasonKey}`"
    @click="openTheme"
  >
    <span class="season-banner__art" aria-hidden="true">
      <i class="season-banner__glow"></i>
      <i class="season-banner__ring season-banner__ring--outer"></i>
      <i class="season-banner__ring season-banner__ring--inner"></i>
      <i class="season-banner__spark season-banner__spark--one"></i>
      <i class="season-banner__spark season-banner__spark--two"></i>
      <span class="season-banner__glyph">
        <AppIcon name="sparkles" :size="108" :stroke-width="0.7" />
      </span>
    </span>
    <div class="season-banner__shade"></div>
    <div class="season-banner__content">
      <div class="season-banner__head">
        <span class="season-banner__month">{{ month }}月</span>
        <div>
          <small>{{ hospitalName }} · 本月时令主题</small>
          <strong>{{ headline }}</strong>
        </div>
        <button class="season-banner__cta" type="button" @click.stop="openTheme">
          查看主题
          <AppIcon name="arrowRight" :size="13" />
        </button>
      </div>
      <p>{{ focus }}</p>
      <div class="season-banner__topics">
        <button
          v-for="(topic, index) in topics.slice(0, 2)"
          :key="`${topic.title}-${index}`"
          type="button"
          @click.stop="openTopic(index)"
        >
          <i>{{ topic.dept }}</i>
          <span>{{ topic.title }}</span>
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { useCatalogStore } from "@/stores/catalog";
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
  () => catalog.hospitalById(hospitalId.value)?.short || "本院"
);
const seasonal = computed(
  () =>
    catalog.seasonal.find((item) => Number(item.month) === month.value) ||
    catalog.seasonal[0]
);
const theme = computed(() => catalog.themeFor(hospitalId.value, month.value));
const headline = computed(() =>
  String(theme.value?.season || seasonal.value?.season || "").replace(
    /^[（(][^）)]+[）)]\s*/,
    ""
  )
);
const focus = computed(() => theme.value?.focus || seasonal.value?.focus || "");
const seasonKey = computed(() => {
  if ([12, 1, 2].includes(month.value)) return "winter";
  if ([3, 4, 5].includes(month.value)) return "spring";
  if ([6, 7, 8].includes(month.value)) return "summer";
  return "autumn";
});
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
  router.push({
    path: `/themes/${month.value}`,
    query: { hospitalId: hospitalId.value }
  });
}

function openTopic(index) {
  router.push({
    path: `/themes/${month.value}`,
    query: { topic: String(index), hospitalId: hospitalId.value }
  });
}
</script>
