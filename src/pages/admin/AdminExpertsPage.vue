<template>
  <div class="admin-experts-page">
    <div v-if="session.isSuperadmin" class="admin-scope">
      <label><AppIcon name="building" :size="13" /> 医院范围</label>
      <select :value="hospitalId" @change="onHospitalChange">
        <option value="" disabled>请选择医院</option>
        <option v-for="item in catalog.activeHospitals" :key="item.id" :value="item.id">
          {{ item.name }}
        </option>
      </select>
    </div>

    <div v-if="hospitalId" class="admin-search">
      <AppIcon name="search" :size="15" />
      <input v-model.trim="search" type="search" placeholder="搜索姓名、科室或擅长方向" />
    </div>
    <p v-if="hospitalId" class="admin-hint">
      <AppIcon name="alert" :size="12" />
      专家字段参考院方整理表：姓名、履约机构、科室/任职、科室方向、服务类型、履约城市、擅长/专业优势、简介/履历、预约时间。表格未提供性别时使用中性医疗头像。
    </p>

    <div v-if="experts.length" class="doctor-admin-list">
      <button
        v-for="item in experts"
        :key="item.id"
        class="doctor-admin-card"
        type="button"
        @click="openEditor(item.id)"
      >
        <span class="doctor-admin-card__avatar">
          <img :src="expertThumbUrl(item)" :alt="item.name" loading="lazy" />
          <i class="tier-dot" :class="`tier-dot--${item.tier}`">
            {{ tierMeta(item.tier).short.slice(0, 2) }}
          </i>
        </span>
        <span class="doctor-admin-card__body">
          <span class="doctor-admin-card__head">
            <strong>{{ item.name }}</strong>
            <span :class="item.published === false ? 'is-off' : 'is-on'">
              {{ item.published === false ? "未显示" : "已显示" }}
            </span>
          </span>
          <span class="doctor-admin-card__role">{{ item.deptTitle }} · {{ item.dept }}</span>
          <span class="doctor-admin-card__hospital">
            <strong class="hospital-name">{{ item.hospital }}</strong>
            · {{ coverageText(item) }}
          </span>
          <span class="doctor-admin-card__services">
            <span v-for="service in item.services" :key="service">{{ service }}</span>
            <i>提前 {{ item.leadDays }} 天申请</i>
            <i v-if="themeMonths(item).length">{{ themeMonths(item).length }} 个月令课题</i>
          </span>
        </span>
        <span class="doctor-admin-card__edit">
          <AppIcon name="edit" :size="13" />
        </span>
      </button>
    </div>
    <div v-else class="empty-state">
      <span class="empty-state__icon">
        <AppIcon :name="hospitalId ? 'experts' : 'building'" :size="26" />
      </span>
      <h3>{{ hospitalId ? "暂无专家" : "请选择医院" }}</h3>
      <p>{{ hospitalId ? "点击右上角新增本院专家。" : "超级管理员需先选择医院，再查看或维护该院专家。" }}</p>
    </div>
    <AdminExpertEditorSheet
      v-model="editorOpen"
      :expert-id="editorExpertId"
      @saved="onSaved"
    />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useAdminScope } from "@/composables/useAdminScope";
import { usePageScroll } from "@/composables/usePageScroll";
import { useSessionState } from "@/composables/useSessionState";
import { tierMeta } from "@/utils/coverage";
import { expertThumbUrl } from "@/utils/expert";
import AppIcon from "@/components/AppIcon.vue";
import AdminExpertEditorSheet from "@/components/admin/AdminExpertEditorSheet.vue";

defineOptions({ name: "AdminExperts" });
usePageScroll("AdminExperts");

const catalog = useCatalogStore();
const session = useSessionStore();
const { scopeHospitalId: hospitalId, setScope } =
  useAdminScope("AdminExperts");
const search = useSessionState("admin.experts.search", "");
const editorOpen = ref(false);
const editorExpertId = ref("");
const experts = computed(() => {
  const q = search.value.toLowerCase();
  return catalog.publishedExperts
    .concat(catalog.experts.filter((expert) => expert.published === false))
    .filter(
      (item, index, all) =>
        all.findIndex((candidate) => candidate.id === item.id) === index
    )
    .filter((item) => item.hospitalId === hospitalId.value)
    .filter((item) => {
      if (!q) return true;
      return `${item.name} ${item.dept} ${item.deptTitle} ${item.specialty}`
        .toLowerCase()
        .includes(q);
    });
});

function coverageText(item) {
  const cities = Array.isArray(item.coverageCities)
    ? item.coverageCities.filter(Boolean)
    : [item.coverage || "全国"];
  if (!cities.length) return "待配置";
  if (cities.includes("全国")) return "全国";
  if (cities.length <= 3) return cities.join(" / ");
  return `${cities.slice(0, 2).join(" / ")} 等 ${cities.length} 城`;
}

function themeMonths(item) {
  const themes = catalog.themes.filter(
    (theme) => theme.hospitalId === item.hospitalId
  );
  return themes
    .filter((theme) =>
      (theme.topics || []).some(
        (topic) => String(topic.expertId || "") === String(item.id)
      )
    )
    .map((theme) => theme.month);
}

function onHospitalChange(event) {
  setScope(event.target.value);
}

function openEditor(id = "") {
  editorExpertId.value = String(id || "");
  editorOpen.value = true;
}

function onSaved() {
  editorOpen.value = false;
}

function onAddExpert() {
  openEditor("");
}

onMounted(() => window.addEventListener("admin:expert-add", onAddExpert));
onBeforeUnmount(() =>
  window.removeEventListener("admin:expert-add", onAddExpert)
);
</script>
