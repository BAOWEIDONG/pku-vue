<template>
  <div class="screen experts-screen">
    <header class="page-head page-head--tight">
      <span class="eyebrow"><i></i> Expert Network</span>
      <h1>专家库</h1>
      <p>
        {{
          service === "all"
            ? "按医院、梯队、科室、服务类型与时令主题匹配专家。"
            : `当前展示「${service}」对应专家。`
        }}
      </p>
    </header>

    <div class="expert-sticky-switch">
      <div class="expert-toolbar__row">
        <div class="segmented segmented--scope">
          <button
            type="button"
            :class="{ 'is-active': scope === 'nearby' }"
            @click="scope = 'nearby'"
          >
            当前医院 <span>{{ nearbyCount }}</span>
          </button>
          <button
            type="button"
            :class="{ 'is-active': scope === 'all' }"
            @click="scope = 'all'"
          >
            全部医院 <span>{{ allScopeCount }}</span>
          </button>
        </div>
        <button
          class="icon-button"
          :class="{ 'is-active': searchOpen }"
          type="button"
          aria-label="搜索专家"
          @click="searchOpen = !searchOpen"
        >
          <AppIcon name="search" :size="17" />
        </button>
      </div>

      <div v-if="searchOpen" class="expert-search">
        <AppIcon name="search" :size="16" />
        <input
          v-model.trim="search"
          type="search"
          placeholder="搜索姓名、医院、科室或主题"
          autocomplete="off"
        />
        <button type="button" aria-label="清空" @click="search = ''">
          <AppIcon name="x" :size="12" />
        </button>
      </div>
    </div>

    <div class="expert-toolbar">
      <div class="filter-scroll filter-scroll--tier">
        <button
          v-for="item in tierFilters"
          :key="item.id"
          class="chip"
          :class="{ 'is-active': tier === item.id }"
          type="button"
          @click="tier = item.id"
        >
          {{ item.label }}
        </button>
        <i class="filter-divider"></i>
        <button
          class="chip"
          :class="{ 'is-active': availability === 'bookable' }"
          type="button"
          @click="availability = 'bookable'"
        >
          当前可约<span class="chip__count">{{ bookableCount }}</span>
        </button>
        <button
          class="chip"
          :class="{ 'is-active': availability === 'local' }"
          type="button"
          @click="availability = 'local'"
        >
          只看当地可约<span class="chip__count">{{ localCount }}</span>
        </button>
        <button
          class="chip"
          :class="{ 'is-active': availability === 'all' }"
          type="button"
          @click="availability = 'all'"
        >
          全部专家<span class="chip__count">{{ scopeAllCount }}</span>
        </button>
      </div>

      <div v-if="month" class="filter-scroll filter-scroll--services">
        <span class="filter-label">服务类型</span>
        <button class="chip is-active" type="button">讲座</button>
        <span class="filter-month-note">
          <AppIcon name="sparkles" :size="10" />
          月令主题仅对应讲座，按课题履约地筛选
        </span>
        <button class="filter-reset-link" type="button" @click="month = 0">
          清除月令筛选
        </button>
      </div>
      <div v-else class="filter-scroll filter-scroll--services">
        <span class="filter-label">服务类型</span>
        <button
          class="chip"
          :class="{ 'is-active': service === 'all' }"
          type="button"
          @click="service = 'all'"
        >
          全部服务
        </button>
        <button
          v-for="item in serviceFilters"
          :key="item.id"
          class="chip"
          :class="{ 'is-active': service === item.id }"
          type="button"
          @click="service = service === item.id ? 'all' : item.id"
        >
          {{ item.label }}<span class="chip__count">{{ item.count }}</span>
        </button>
      </div>

      <div class="expert-select-filters">
        <label>
          <span>
            <AppIcon name="sparkles" :size="11" />
            月份时令 <em>可选</em>
          </span>
          <AppSelect
            v-model="month"
            :options="monthFilterOptions"
            title="选择月份时令"
            variant="compact"
          />
        </label>
        <label>
          <span>
            <AppIcon name="users" :size="11" />
            科室方向
          </span>
          <AppSelect
            v-model="dept"
            :options="departmentFilterOptions"
            title="选择科室方向"
            variant="compact"
          />
        </label>
      </div>

      <p class="expert-toolbar__hint">
        <AppIcon name="location" :size="11" />
        {{ scopeHint }}
      </p>
      <p v-if="month && month !== currentMonthValue" class="expert-toolbar__hint is-readonly">
        <AppIcon name="history" :size="11" />
        非本月时令主题仅供浏览，可查看专家资料；预约请选择本月主题或使用普通活动预约。
      </p>
    </div>

    <div class="expert-result-meta">
      <span>
        <b>{{ experts.length }}</b> 位专家{{ availabilityText }}
      </span>
      <span>{{ scopeDescription }}</span>
    </div>

    <div v-if="experts.length" class="expert-list">
      <ExpertCard
        v-for="expert in experts"
        :key="expert.id"
        :expert="expert"
        :month="month"
        :service="service !== 'all' && !month ? service : ''"
      />
    </div>
    <div v-else class="empty-state">
      <span class="empty-state__icon">
        <AppIcon :name="service === '1V1报告解读' ? 'users' : 'search'" :size="26" />
      </span>
      <h3>
        {{
          service === "1V1报告解读"
            ? "当前范围暂无可提供 1V1 报告解读的专家"
            : "没有匹配的可预约专家"
        }}
      </h3>
      <p>
        {{
          service === "1V1报告解读"
            ? "专家为预约必选项。可切换到全部地区查看，或发起提需由医院运营人员电话沟通匹配。"
            : "可以切换“全部地区”，或发起提需由院方协助匹配。"
        }}
      </p>
      <RouterLink to="/demands/new" class="btn btn--primary btn--sm">
        发起提需
      </RouterLink>
    </div>

    <div class="expert-bottom-cta">
      <div>
        <strong>没有合适的专家？</strong>
        <span>提交提需，院方电话沟通匹配</span>
      </div>
      <RouterLink to="/demands/new" class="btn btn--primary btn--sm">
        发起提需
      </RouterLink>
    </div>

    <CityPicker v-model="cityOpen" @selected="scope = 'nearby'" />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onDeactivated, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { SERVICES, SERVICE_IDS } from "@/constants";
import { useCatalogStore } from "@/stores/catalog";
import { usePageScroll } from "@/composables/usePageScroll";
import { useSessionState } from "@/composables/useSessionState";
import { currentMonth as getCurrentMonth } from "@/utils/date";
import AppIcon from "@/components/AppIcon.vue";
import ExpertCard from "@/components/ExpertCard.vue";
import CityPicker from "@/components/CityPicker.vue";
import AppSelect from "@/components/AppSelect.vue";

defineOptions({ name: "ExpertsPage" });
usePageScroll("Experts");

const route = useRoute();
const router = useRouter();
const catalog = useCatalogStore();
const cityOpen = ref(false);
const search = useSessionState("experts.search", String(route.query.q || ""));
const searchOpen = useSessionState(
  "experts.searchOpen",
  Boolean(search.value)
);
const scope = useSessionState(
  "experts.scope",
  route.query.scope === "all" ? "all" : "nearby"
);
const tier = useSessionState(
  "experts.tier",
  ["elite", "director", "specialist"].includes(String(route.query.tier))
    ? String(route.query.tier)
    : "all"
);
const service = useSessionState(
  "experts.service",
  Number(route.query.month) > 0
    ? "讲座"
    : SERVICE_IDS.includes(String(route.query.service))
      ? String(route.query.service)
      : "all"
);
const month = useSessionState(
  "experts.month",
  Number(route.query.month) || 0
);
const dept = useSessionState("experts.dept", "all");
const currentMonthValue = getCurrentMonth();
const availability = useSessionState(
  "experts.availability",
  route.query.all === "1"
    ? "all"
    : route.query.local === "1"
      ? "local"
      : "bookable"
);

const tierFilters = [
  { id: "all", label: "全部梯队" },
  { id: "elite", label: "大咖" },
  { id: "director", label: "主任" },
  { id: "specialist", label: "专业" }
];
const monthOptions = Array.from({ length: 12 }, (_, index) => {
  const value = index + 1;
  return {
    month: value,
    season: catalog.seasonal.find((item) => Number(item.month) === value)?.season || ""
  };
});
const monthFilterOptions = computed(() => [
  { value: 0, label: "不筛选月令" },
  ...monthOptions.map((item) => ({
    value: item.month,
    label: `${item.month}月 · ${item.season}`
  }))
]);
const departmentFilterOptions = computed(() => [
  { value: "all", label: "全部科室" },
  ...catalog.departments().map((item) => ({ value: item, label: item }))
]);
const hospitalId = computed(() => catalog.currentHospital?.id || "");
const baseOptions = computed(() => ({
  hospitalId: hospitalId.value,
  tier: tier.value,
  service: service.value,
  dept: dept.value,
  month: month.value,
  search: search.value
}));
const scopeAll = computed(() =>
  catalog.filteredExperts({
    ...baseOptions.value,
    scope: scope.value,
    availability: "all"
  })
);
function isBookable(expert) {
  return month.value
    ? catalog.expertHasOpenSlots(expert, month.value)
    : catalog.expertBookable(expert);
}
const experts = computed(() => {
  if (availability.value === "bookable") {
    return scopeAll.value.filter(isBookable);
  }
  if (availability.value === "local") {
    const localIds = new Set(
      catalog.hospitalsForCity(catalog.currentCity).map((item) => item.id)
    );
    return scopeAll.value.filter(
      (expert) =>
        localIds.has(expert.hospitalId) && isBookable(expert)
    );
  }
  return scopeAll.value;
});
const countFor = (nextScope, nextAvailability) =>
  catalog.filteredExperts({
    ...baseOptions.value,
    scope: nextScope,
    availability: "all"
  }).filter((expert) => {
    if (nextAvailability === "all") return true;
    if (!isBookable(expert)) return false;
    if (nextAvailability === "local") {
      const localIds = new Set(
        catalog.hospitalsForCity(catalog.currentCity).map((item) => item.id)
      );
      return localIds.has(expert.hospitalId);
    }
    return true;
  }).length;
const nearbyCount = computed(() => countFor("nearby", "bookable"));
const allScopeCount = computed(() => countFor("all", "bookable"));
const bookableCount = computed(() => countFor(scope.value, "bookable"));
const localCount = computed(() => countFor(scope.value, "local"));
const scopeAllCount = computed(() => countFor(scope.value, "all"));
const serviceFilters = computed(() =>
  SERVICES.map((item) => ({
    id: item.id,
    label: item.id === "健康咨询" ? "健康咨询" : item.id,
    count: catalog.filteredExperts({
      ...baseOptions.value,
      scope: scope.value,
      service: item.id,
      availability: availability.value === "all" ? "all" : "bookable"
    }).length
  }))
);
const availabilityText = computed(() =>
  availability.value === "bookable"
    ? " · 当前可约"
    : availability.value === "local"
      ? " · 当地医院可约"
      : ""
);

function applyRouteQuery(query = {}) {
  const targetHospitalId = String(query.hospitalId || "");
  if (
    targetHospitalId &&
    catalog.hospitalById(targetHospitalId) &&
    targetHospitalId !== catalog.currentHospital?.id
  ) {
    catalog.selectHospital(targetHospitalId);
  }
  const nextMonth = Number(query.month) > 0 ? Number(query.month) : 0;
  month.value = nextMonth;
  scope.value = query.scope === "all" ? "all" : "nearby";
  tier.value = ["elite", "director", "specialist"].includes(String(query.tier))
    ? String(query.tier)
    : "all";
  service.value = nextMonth
    ? "讲座"
    : SERVICE_IDS.includes(String(query.service))
      ? String(query.service)
      : "all";
  availability.value =
    query.all === "1" ? "all" : query.local === "1" ? "local" : "bookable";
  search.value = String(query.q || "");
  if (search.value) searchOpen.value = true;
  dept.value = String(query.dept || "all");
}

watch(
  () => route.query,
  (query) => {
    if (route.name !== "Experts") return;
    if (!Object.keys(query).length) return;
    applyRouteQuery(query);
  },
  { immediate: true, deep: true }
);

const scopeDescription = computed(() => {
  const region = `${catalog.currentProvince.replace("市", "")}${
    catalog.currentCity !== catalog.currentProvince
      ? ` · ${catalog.currentCity.replace("市", "")}`
      : ""
  }`;
  return scope.value === "nearby"
    ? catalog.currentHospital?.name || "就近医院"
    : `${availability.value === "local" ? "当地医院" : "全部医院"} · ${region}${
        month.value ? "时令课题可履约" : "可履约"
      }`;
});
const scopeHint = computed(() => {
  if (scope.value === "nearby") {
    return `优先展示 ${catalog.currentHospital?.name || "就近医院"}${
      availability.value === "all"
        ? " · 含暂无号源专家"
        : availability.value === "local"
          ? " · 仅显示本院可约专家"
          : " · 仅显示当前可约专家"
    }`;
  }
  return `${availability.value === "local" ? "当地医院" : "全部医院"}中，展示可服务${catalog.currentCity.replace(
    "市",
    ""
  )}的专家${availability.value === "all" ? " · 含暂无号源" : " · 当前可约"}`;
});

watch(month, (value) => {
  if (value) service.value = "讲座";
});
let queryTimer = 0;

function flushQuery() {
  window.clearTimeout(queryTimer);
  queryTimer = 0;
  if (route.name !== "Experts") return;
  const query = {};
  if (route.query.hospitalId) query.hospitalId = route.query.hospitalId;
  if (scope.value === "all") query.scope = "all";
  if (tier.value !== "all") query.tier = tier.value;
  if (service.value !== "all") query.service = service.value;
  if (month.value) query.month = String(month.value);
  if (dept.value !== "all") query.dept = dept.value;
  if (search.value) query.q = search.value;
  if (availability.value === "all") query.all = "1";
  if (availability.value === "local") query.local = "1";
  const target = router.resolve({
    name: route.name,
    params: route.params,
    query
  });
  if (target.fullPath !== route.fullPath) router.replace({ query });
}

watch([scope, tier, service, month, dept, availability, search], () => {
  window.clearTimeout(queryTimer);
  queryTimer = window.setTimeout(flushQuery, 180);
});

onDeactivated(() => window.clearTimeout(queryTimer));
onBeforeUnmount(() => window.clearTimeout(queryTimer));
</script>
