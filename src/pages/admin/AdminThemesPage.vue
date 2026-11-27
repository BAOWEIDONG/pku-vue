<template>
  <div class="screen admin-themes-page">
    <PageHeader
      title="时令主题"
      eyebrow="月份 · 课题 · 绑定专家 · 覆盖城市"
      subtitle="每个医院独立维护，月令主题仅对应健康讲座"
      :back="false"
    />
    <div v-if="session.isSuperadmin" class="admin-expert-toolbar section-gutter">
      <label class="form-select">
        <select v-model="hospitalId">
          <option v-for="item in catalog.activeHospitals" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
        <AppIcon name="chevronDown" :size="14" />
      </label>
    </div>
    <div class="theme-admin-list section-gutter">
      <RouterLink
        v-for="item in themes"
        :key="item.id"
        :to="`/admin/themes/${item.id}`"
        class="theme-admin-card"
        :class="{ 'is-current': item.month === currentMonth }"
      >
        <div class="theme-admin-card__image">
          <img :src="assetUrl(item.image)" alt="" loading="lazy" />
          <span>{{ item.month }}月</span>
          <em v-if="item.month === currentMonth">本月</em>
        </div>
        <div class="theme-admin-card__copy">
          <strong>{{ headline(item.season) }}</strong>
          <p>{{ item.focus }}</p>
          <div>
            <span>{{ item.topics.length }} 个课题</span>
            <span>{{ item.expertIds.length }} 位专家</span>
            <span>{{ item.coverageLabels?.join("、") }}</span>
          </div>
        </div>
        <AppIcon name="chevronRight" :size="18" />
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { assetUrl } from "@/utils/assets";
import { currentMonth as getCurrentMonth } from "@/utils/date";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";

const catalog = useCatalogStore();
const session = useSessionStore();
const hospitalId = ref(
  session.isSuperadmin
    ? catalog.currentHospital?.id || catalog.activeHospitals[0]?.id || ""
    : session.adminHospitalId
);
const currentMonth = getCurrentMonth();
const themes = computed(() => catalog.themesForHospital(hospitalId.value));

function headline(value) {
  return String(value || "").replace(/^[（(][^）)]+[）)]\s*/, "");
}
</script>
