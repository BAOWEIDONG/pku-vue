<template>
  <button type="button" class="expert-card" @click="open">
    <span class="expert-card__media">
      <img
        :src="expertThumbUrl(expert)"
        :alt="expert.name"
        width="88"
        height="118"
        loading="lazy"
        decoding="async"
      />
      <span class="expert-card__tier tier-tag" :class="`tier-tag--${expert.tier}`">
        {{ tierMeta(expert.tier).short }}
      </span>
    </span>
    <span class="expert-card__body">
      <span class="expert-card__head">
        <span>
          <strong>{{ expert.name }}</strong>
          <i>{{ expert.deptTitle || expert.dept }}</i>
        </span>
        <span class="expert-card__avail" :class="bookable ? 'is-open' : 'is-full'">
          <template v-if="bookable">
            {{ month ? `${month}月` : "" }}可约 {{ formatMonthDay(nextDate) }}
          </template>
          <template v-else>
            {{ month ? `${month}月暂无号源` : "暂无号源" }}
          </template>
        </span>
      </span>
      <span class="expert-card__hospital">
        <AppIcon name="building" :size="12" />
        <strong class="hospital-name">{{ expert.hospital }}</strong>
        <template v-if="expert.dept"> · {{ expert.dept }}</template>
      </span>
      <span class="expert-card__intro">{{ expertSpecialty(expert) }}</span>
      <span class="expert-card__foot">
        <span class="expert-card__services">
          <span v-for="service in shownServices" :key="service">
            {{ serviceShortLabel(service) }}
          </span>
        </span>
        <span class="expert-card__more">
          详情
          <AppIcon name="chevronRight" :size="11" />
        </span>
      </span>
    </span>
  </button>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { useCatalogStore } from "@/stores/catalog";
import { tierMeta } from "@/utils/coverage";
import {
  expertThumbUrl,
  expertSpecialty,
  formatMonthDay,
  serviceShortLabel
} from "@/utils/expert";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  expert: { type: Object, required: true },
  month: { type: Number, default: 0 },
  service: { type: String, default: "" }
});
const router = useRouter();
const catalog = useCatalogStore();
const dates = computed(() =>
  catalog.availableDatesForExpert(props.expert.id, {
    month: props.month
  })
);
const bookable = computed(() => dates.value.length > 0);
const nextDate = computed(() => dates.value[0]?.date || "");
const shownServices = computed(() =>
  props.month ? ["讲座"] : props.expert.services || []
);

function open() {
  router.push({
    path: `/experts/${props.expert.id}`,
    query: {
      ...(props.month ? { month: props.month } : {}),
      ...(props.service ? { service: props.service } : {})
    }
  });
}
</script>
