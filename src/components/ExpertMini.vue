<template>
  <button type="button" class="expert-mini" @click="open">
    <span class="expert-mini__media">
      <img
        :src="expertAvatarUrl(expert)"
        :alt="expert.name"
        width="74"
        height="88"
        loading="lazy"
        decoding="async"
      />
      <span class="tier-dot" :class="`tier-dot--${expert.tier}`">
        {{ tierMeta(expert.tier).short.replace("医生", "").replace("专家", "") }}
      </span>
    </span>
    <span class="expert-mini__body">
      <span class="expert-mini__name">
        {{ expert.name }}
        <i>{{ expert.deptTitle || expert.dept }}</i>
      </span>
      <span class="expert-mini__hospital">
        <strong class="hospital-name">{{ expert.hospital }}</strong>
      </span>
      <span class="expert-mini__services">
        <span v-for="service in expert.services" :key="service">
          {{ serviceShortLabel(service) }}
        </span>
      </span>
      <span class="expert-mini__avail" :class="bookable ? 'is-open' : 'is-full'">
        {{
          bookable
            ? `最近可约 ${formatMonthDay(nextDate)}`
            : "暂无可约档期"
        }}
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
  expertAvatarUrl,
  formatMonthDay,
  serviceShortLabel
} from "@/utils/expert";

const props = defineProps({
  expert: { type: Object, required: true }
});
const router = useRouter();
const catalog = useCatalogStore();
const dates = computed(() => catalog.availableDatesForExpert(props.expert.id));
const bookable = computed(() => dates.value.length > 0);
const nextDate = computed(() => dates.value[0]?.date || "");

function open() {
  router.push(`/experts/${props.expert.id}`);
}
</script>
