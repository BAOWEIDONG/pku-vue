<template>
  <article
    class="expert-card vue-expert-card"
    :class="{ 'is-compact': compact }"
    role="button"
    tabindex="0"
    @click="open"
    @keydown.enter="open"
  >
    <div class="expert-card__media">
      <img
        :src="assetUrl(expert.photoCard || expert.photo || expert.avatar)"
        :alt="expert.name"
        loading="lazy"
        decoding="async"
      />
      <span class="tier-tag" :class="`tier-tag--${expert.tier}`">
        {{ tierMeta(expert.tier).short }}
      </span>
      <span class="expert-card__bookable" :class="{ 'is-full': !bookable }">
        <i></i>
        {{ bookable ? `可约 ${remaining} 天` : "暂无可约日" }}
      </span>
    </div>
    <div class="expert-card__body">
      <div class="expert-card__head">
        <div>
          <h3>{{ expert.name }}</h3>
          <p>{{ expert.deptTitle || expert.dept }}</p>
        </div>
        <AppIcon name="chevronRight" :size="17" />
      </div>
      <div class="expert-card__hospital">
        <AppIcon name="hospital" :size="14" />
        <strong>{{ expert.hospital }}</strong>
      </div>
      <p class="expert-card__intro">{{ expert.specialty }}</p>
      <div class="expert-card__services">
        <span v-for="service in expert.services" :key="service">
          {{ service === "健康咨询" ? "巡诊" : service === "1V1报告解读" ? "1V1" : service }}
        </span>
      </div>
      <div v-if="monthTopics.length" class="expert-card__month">
        <AppIcon name="sparkles" :size="14" />
        <span>{{ currentMonth }}月时令 · {{ monthTopics[0].title }}</span>
      </div>
    </div>
  </article>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { useCatalogStore } from "@/stores/catalog";
import { tierMeta } from "@/utils/coverage";
import { assetUrl } from "@/utils/assets";
import { currentMonth as getCurrentMonth } from "@/utils/date";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  expert: { type: Object, required: true },
  compact: Boolean,
  month: { type: Number, default: 0 }
});
const router = useRouter();
const catalog = useCatalogStore();
const currentMonth = computed(() => props.month || getCurrentMonth());
const dates = computed(() => catalog.availableDatesForExpert(props.expert.id));
const bookable = computed(() => dates.value.length > 0);
const remaining = computed(() => dates.value.length);
const monthTopics = computed(() =>
  catalog.topicsForExpert(props.expert, currentMonth.value)
);

function open() {
  router.push({
    path: `/experts/${props.expert.id}`,
    query: props.month ? { month: props.month } : {}
  });
}
</script>
