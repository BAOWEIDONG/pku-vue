<template>
  <div class="screen admin-experts-page">
    <PageHeader
      title="专家管理"
      eyebrow="本院专家 · 服务类型 · 履约属地"
      subtitle="新增与编辑字段统一按专家信息表维护"
      :back="false"
    >
      <template #actions>
        <RouterLink to="/admin/experts/new" class="icon-button"><AppIcon name="plus" :size="20" /></RouterLink>
      </template>
    </PageHeader>
    <div class="admin-expert-toolbar section-gutter">
      <label v-if="session.isSuperadmin" class="form-select">
        <select v-model="hospitalId">
          <option v-for="item in catalog.activeHospitals" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
        <AppIcon name="chevronDown" :size="14" />
      </label>
      <label class="search-box">
        <AppIcon name="search" :size="16" />
        <input v-model.trim="search" placeholder="搜索姓名 / 科室 / 专长" />
      </label>
    </div>
    <div class="filter-scroll filter-scroll--page">
      <button
        v-for="item in tierFilters"
        :key="item.id"
        type="button"
        class="chip"
        :class="{ 'is-active': tier === item.id }"
        @click="tier = item.id"
      >
        {{ item.label }}
      </button>
      <span class="filter-divider"></span>
      <button type="button" class="chip" :class="{ 'is-active': status === 'published' }" @click="status = status === 'published' ? 'all' : 'published'">已显示</button>
      <button type="button" class="chip" :class="{ 'is-active': status === 'hidden' }" @click="status = status === 'hidden' ? 'all' : 'hidden'">已隐藏</button>
    </div>
    <div class="admin-expert-count section-gutter">
      <strong>{{ experts.length }}</strong> 位专家
      <span>当前医院：{{ hospitalLabel }}</span>
    </div>
    <div class="admin-doctor-list section-gutter">
      <article v-for="item in experts" :key="item.id" class="admin-doctor-card">
        <div class="admin-doctor-card__avatar">
          <img :src="assetUrl(item.photoCard || item.avatar)" alt="" />
          <i :class="`tier-dot tier-dot--${item.tier}`">{{ tierMeta(item.tier).short }}</i>
        </div>
        <div class="admin-doctor-card__body">
          <div class="admin-doctor-card__head">
            <div>
              <strong>{{ item.name }}</strong>
              <span>{{ item.deptTitle }}</span>
            </div>
            <button
              type="button"
              class="visibility-pill"
              :class="{ 'is-on': item.published !== false }"
              @click="toggle(item)"
            >
              <i></i>{{ item.published !== false ? "已显示" : "已隐藏" }}
            </button>
          </div>
          <p class="admin-doctor-card__hospital"><AppIcon name="hospital" :size="13" /><strong>{{ item.hospital }}</strong></p>
          <p class="admin-doctor-card__dept">{{ item.dept }} · {{ item.specialty }}</p>
          <div class="admin-doctor-card__services">
            <span v-for="service in item.services" :key="service">{{ service }}</span>
            <i>{{ item.coverage }}</i>
          </div>
          <div class="admin-doctor-card__foot">
            <span>提前 {{ item.leadDays }} 天 · {{ availableDays(item) }} 个可约日</span>
            <RouterLink :to="`/admin/experts/${item.id}/edit`" class="text-link">
              编辑
              <AppIcon name="chevronRight" :size="14" />
            </RouterLink>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { assetUrl } from "@/utils/assets";
import { tierMeta } from "@/utils/coverage";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";

const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const hospitalId = ref(
  session.isSuperadmin
    ? catalog.currentHospital?.id || catalog.activeHospitals[0]?.id || ""
    : session.adminHospitalId
);
const search = ref("");
const tier = ref("all");
const status = ref("all");
const tierFilters = [
  { id: "all", label: "全部梯队" },
  { id: "specialist", label: "专业医生" },
  { id: "director", label: "主任专家" },
  { id: "elite", label: "大咖医生" }
];
const hospitalLabel = computed(
  () => catalog.hospitalById(hospitalId.value)?.name || "未绑定医院"
);
const experts = computed(() =>
  catalog.publishedExperts
    .concat(catalog.experts.filter((expert) => expert.published === false))
    .filter(
      (item, index, all) =>
        all.findIndex((candidate) => candidate.id === item.id) === index
    )
    .filter((item) => item.hospitalId === hospitalId.value)
    .filter((item) => tier.value === "all" || item.tier === tier.value)
    .filter((item) =>
      status.value === "all"
        ? true
        : status.value === "published"
          ? item.published !== false
          : item.published === false
    )
    .filter((item) => {
      const q = search.value.toLowerCase();
      if (!q) return true;
      return `${item.name} ${item.dept} ${item.deptTitle} ${item.specialty}`
        .toLowerCase()
        .includes(q);
    })
);

function availableDays(item) {
  return catalog.availableDatesForExpert(item.id).length;
}

async function toggle(item) {
  const saved = await catalog.toggleExpertPublished(item.id);
  if (!saved) {
    ui.error("状态更新失败，请稍后重试。");
    return;
  }
  ui.success(item.published === false ? "专家已显示" : "专家已隐藏");
}
</script>
