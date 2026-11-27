<template>
  <div class="screen experts-screen">
    <PageHeader
      title="专家库"
      eyebrow="北京大学国际医院 · 名医入企"
      subtitle="按医院、科室、服务类型与时令主题筛选真实可约专家"
      :back="false"
    >
      <template #actions>
        <button type="button" class="icon-button" @click="cityOpen = true">
          <AppIcon name="location" :size="19" />
        </button>
      </template>
    </PageHeader>

    <div class="experts-sticky">
      <div class="experts-search-row">
        <button type="button" class="hospital-inline" @click="hospitalOpen = true">
          <AppIcon name="hospital" :size="16" />
          <strong>{{ scope === "nearby" ? catalog.currentHospital?.name : "全部医院" }}</strong>
          <AppIcon name="chevronDown" :size="14" />
        </button>
        <label class="search-box">
          <AppIcon name="search" :size="17" />
          <input v-model.trim="search" type="search" placeholder="搜索专家、科室、专长" />
          <button v-if="search" type="button" @click="search = ''">
            <AppIcon name="x" :size="14" />
          </button>
        </label>
      </div>
      <div class="segmented experts-scope">
        <button
          type="button"
          :class="{ 'is-active': scope === 'nearby' }"
          @click="scope = 'nearby'"
        >
          当前医院
          <span>{{ nearbyCount }}</span>
        </button>
        <button
          type="button"
          :class="{ 'is-active': scope === 'all' }"
          @click="scope = 'all'"
        >
          全国可约
          <span>{{ allCount }}</span>
        </button>
      </div>
      <div class="filter-scroll experts-filter-scroll">
        <button
          type="button"
          class="chip"
          :class="{ 'is-active': availability === 'bookable' }"
          @click="toggleBookable"
        >
          <AppIcon name="checkCircle" :size="13" />
          只看可约
        </button>
        <span class="filter-divider"></span>
        <button
          v-for="item in tierOptions"
          :key="item.id"
          type="button"
          class="chip"
          :class="{ 'is-active': tier === item.id }"
          @click="tier = tier === item.id ? 'all' : item.id"
        >
          {{ item.label }}
        </button>
        <button
          v-for="item in serviceOptions"
          :key="item.id"
          type="button"
          class="chip"
          :class="{ 'is-active': service === item.id }"
          @click="toggleService(item.id)"
        >
          {{ item.label }}
        </button>
      </div>
      <div class="filter-scroll experts-filter-scroll is-secondary">
        <button
          type="button"
          class="chip"
          :class="{ 'is-active': month === 0 }"
          @click="month = 0"
        >
          不限月份
        </button>
        <button
          v-for="item in monthOptions"
          :key="item.month"
          type="button"
          class="chip"
          :class="{ 'is-active': month === item.month }"
          @click="toggleMonth(item.month)"
        >
          {{ item.month }}月时令
        </button>
        <span class="filter-divider"></span>
        <button
          type="button"
          class="chip"
          :class="{ 'is-active': dept === 'all' }"
          @click="dept = 'all'"
        >
          全部科室
        </button>
        <button
          v-for="item in catalog.departments()"
          :key="item"
          type="button"
          class="chip"
          :class="{ 'is-active': dept === item }"
          @click="dept = dept === item ? 'all' : item"
        >
          {{ item }}
        </button>
      </div>
      <div class="expert-result-meta">
        <span>
          <b>{{ experts.length }}</b> 位专家
          <i>·</i>
          {{ catalog.currentCity.replace("市", "") }}
          <template v-if="month">· {{ month }}月时令</template>
        </span>
        <button v-if="hasFilter" type="button" class="filter-reset-link" @click="reset">
          清除筛选
        </button>
      </div>
    </div>

    <div v-if="month && themeNote" class="theme-filter-note section-gutter">
      <AppIcon name="sparkles" :size="17" />
      <span>
        <strong>{{ month }}月「{{ headline }}」</strong>
        <small>仅展示本月已绑定且当前城市可履约的讲座专家</small>
      </span>
    </div>

    <div v-if="experts.length" class="expert-stack section-gutter experts-list">
      <ExpertCard
        v-for="expert in experts"
        :key="expert.id"
        :expert="expert"
        :month="month"
      />
    </div>
    <div v-else class="section-gutter">
      <EmptyState
        title="没有符合条件的专家"
        description="请尝试放宽筛选条件，或提交提需由院方项目组协助匹配。"
        icon="search"
      >
        <div class="empty-actions">
          <button type="button" class="btn btn--ghost btn--sm" @click="reset">
            清除筛选
          </button>
          <RouterLink to="/demands/new" class="btn btn--primary btn--sm">
            发起提需
          </RouterLink>
        </div>
      </EmptyState>
    </div>

    <HospitalSwitcher
      v-model="hospitalOpen"
      @selected="scope = 'nearby'"
    />
    <CityPicker v-model="cityOpen" @selected="onCitySelected" />
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { SERVICES, TIERS } from "@/constants";
import { useCatalogStore } from "@/stores/catalog";
import { useUiStore } from "@/stores/ui";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import ExpertCard from "@/components/ExpertCard.vue";
import EmptyState from "@/components/EmptyState.vue";
import HospitalSwitcher from "@/components/HospitalSwitcher.vue";
import CityPicker from "@/components/CityPicker.vue";

defineOptions({ name: "ExpertsPage" });

const route = useRoute();
const router = useRouter();
const catalog = useCatalogStore();
const ui = useUiStore();
const hospitalOpen = ref(false);
const cityOpen = ref(false);
const search = ref(String(route.query.q || ""));
const scope = ref(
  route.query.scope === "all" ? "all" : "nearby"
);
const tier = ref(
  ["elite", "director", "specialist"].includes(String(route.query.tier))
    ? String(route.query.tier)
    : "all"
);
const service = ref(
  Number(route.query.month) > 0
    ? "讲座"
    : ["讲座", "健康咨询", "1V1报告解读"].includes(String(route.query.service))
    ? String(route.query.service)
    : "all"
);
const month = ref(Number(route.query.month) || 0);
const dept = ref("all");
const availability = ref(
  route.query.all === "1" ? "all" : "bookable"
);

const tierOptions = [
  { id: "specialist", label: "专业医生" },
  { id: "director", label: "主任专家" },
  { id: "elite", label: "大咖医生" }
];
const serviceOptions = SERVICES.map((item) => ({
  id: item.id,
  label: item.id === "健康咨询" ? "巡诊" : item.short
}));
const monthOptions = Array.from({ length: 12 }, (_, index) => ({
  month: index + 1
}));

const allExperts = computed(() =>
  catalog.filteredExperts({
    scope: scope.value,
    hospitalId: catalog.currentHospital?.id || "",
    tier: tier.value,
    service: service.value,
    dept: dept.value,
    month: month.value,
    availability: "all",
    search: search.value
  })
);
const experts = computed(() => {
  if (availability.value === "bookable") {
    return allExperts.value.filter((expert) =>
      catalog.expertBookable(expert)
    );
  }
  return allExperts.value;
});
const nearbyCount = computed(
  () =>
    catalog.filteredExperts({
      scope: "nearby",
      hospitalId: catalog.currentHospital?.id || "",
      tier: tier.value,
      service: service.value,
      dept: dept.value,
      month: month.value,
      availability: availability.value,
      search: search.value
    }).length
);
const allCount = computed(
  () =>
    catalog.filteredExperts({
      scope: "all",
      tier: tier.value,
      service: service.value,
      dept: dept.value,
      month: month.value,
      availability: availability.value,
      search: search.value
    }).length
);
const hasFilter = computed(
  () =>
    tier.value !== "all" ||
    service.value !== "all" ||
    month.value !== 0 ||
    dept.value !== "all" ||
    Boolean(search.value) ||
    availability.value === "all"
);
const themeNote = computed(() =>
  catalog.themeFor(catalog.currentHospital?.id, month.value)
);
const headline = computed(() =>
  String(themeNote.value?.season || "").replace(/^[（(][^）)]+[）)]\s*/, "")
);

watch([scope, tier, service, month, dept, availability], () => {
  const query = { ...route.query };
  if (scope.value !== "nearby") query.scope = scope.value;
  else delete query.scope;
  if (tier.value !== "all") query.tier = tier.value;
  else delete query.tier;
  if (service.value !== "all") query.service = service.value;
  else delete query.service;
  if (month.value) query.month = String(month.value);
  else delete query.month;
  if (availability.value === "all") query.all = "1";
  else delete query.all;
  router.replace({ query });
});

function toggleBookable() {
  availability.value =
    availability.value === "bookable" ? "all" : "bookable";
  ui.toast(
    availability.value === "bookable" ? "已开启只看可约" : "已显示全部专家"
  );
}

function toggleService(id) {
  if (month.value && id !== "讲座") month.value = 0;
  service.value = service.value === id ? "all" : id;
}

function toggleMonth(value) {
  month.value = month.value === value ? 0 : value;
  if (month.value) service.value = "讲座";
}

function reset() {
  tier.value = "all";
  service.value = "all";
  month.value = 0;
  dept.value = "all";
  search.value = "";
  availability.value = "bookable";
}

function onCitySelected() {
  scope.value = "nearby";
}
</script>
