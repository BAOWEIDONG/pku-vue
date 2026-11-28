<template>
  <div v-if="theme" class="screen admin-theme-editor">
    <PageHeader
      :title="`${theme.month}月时令主题`"
      :eyebrow="hospital?.name"
      subtitle="时令主题只关联健康讲座，非本月主题客户端仅可查看"
      fallback="/admin/themes"
    />
    <section class="theme-editor-hero section-gutter">
      <img :src="assetUrl(theme.image)" alt="" />
      <div>
        <span>{{ theme.month }}月</span>
        <strong>{{ headline(draft.season) }}</strong>
        <p>{{ draft.focus }}</p>
      </div>
    </section>
    <section class="form-section-card section-gutter">
      <h2>主题内容</h2>
      <label class="form-field">
        <span>时令名称 <em>*</em></span>
        <input v-model.trim="draft.season" placeholder="如：（立冬·小雪）初冬进补·防寒护心月" />
      </label>
      <label class="form-field">
        <span>本月焦点 <em>*</em></span>
        <input v-model.trim="draft.focus" placeholder="如：心脑血管高危期 · 慢病越冬" />
      </label>
      <label class="form-field">
        <span>重点关注疾病</span>
        <textarea v-model.trim="draft.diseases" rows="3"></textarea>
      </label>
      <label class="form-field">
        <span>适合行业</span>
        <textarea v-model.trim="draft.industries" rows="2"></textarea>
      </label>
      <label class="form-field">
        <span>主题介绍</span>
        <textarea v-model.trim="draft.intro" rows="4"></textarea>
      </label>
    </section>
    <section class="form-section-card section-gutter">
      <h2>讲座覆盖城市 <em>*</em></h2>
      <p class="form-section-help">
        通过省市级联添加多个城市。仅当前城市在覆盖范围内的机构可看到并预约该主题。
      </p>
      <CoveragePicker v-model="draft.coverageLabels" />
    </section>
    <section class="form-section-card section-gutter">
      <div class="form-section-title-row">
        <h2>课题与主讲专家 <em>*</em></h2>
        <button type="button" class="text-link" @click="addTopic">
          <AppIcon name="plus" :size="14" /> 添加课题
        </button>
      </div>
      <p class="form-section-help">
        每位专家在课题行内只选择一次，不再单独维护“绑定本院医生”列表。
      </p>
      <div class="admin-topic-editor-list">
        <article v-for="(topic, index) in draft.topics" :key="topic.id" class="admin-topic-editor">
          <div class="admin-topic-editor__head">
            <strong>课题 {{ index + 1 }}</strong>
            <button type="button" aria-label="删除课题" @click="removeTopic(index)">
              <AppIcon name="trash" :size="16" />
            </button>
          </div>
          <label class="form-field">
            <span>讲座主题 <em>*</em></span>
            <input v-model.trim="topic.title" placeholder="请输入本月课题名称" />
          </label>
          <div class="form-grid-2">
            <label class="form-field">
              <span>科室 / 病种 <em>*</em></span>
              <input v-model.trim="topic.dept" placeholder="如：心血管" />
            </label>
            <label class="form-field">
              <span>主讲专家 <em>*</em></span>
              <span class="form-select">
                <select v-model="topic.expertId" @change="onExpertChange(topic)">
                  <option value="" disabled>选择本院讲座专家</option>
                  <option v-for="expert in doctorOptions" :key="expert.id" :value="expert.id">
                    {{ expert.name }} · {{ tierMeta(expert.tier).short }} · {{ expert.dept }}
                  </option>
                </select>
                <AppIcon name="chevronDown" :size="14" />
              </span>
            </label>
          </div>
          <div class="topic-expert-preview" v-if="expertOf(topic)">
            <img :src="assetUrl(expertOf(topic).photoCard || expertOf(topic).avatar)" alt="" />
            <div><strong>{{ expertOf(topic).name }}</strong><small>{{ expertOf(topic).deptTitle }} · {{ expertOf(topic).specialty }}</small></div>
          </div>
        </article>
      </div>
    </section>
    <div class="booking-spacer"></div>
    <div class="booking-bottom-bar">
      <button type="button" class="btn btn--ghost" @click="goBack">取消</button>
      <button type="button" class="btn btn--primary" @click="save">
        保存主题
        <AppIcon name="check" :size="16" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { assetUrl } from "@/utils/assets";
import { tierMeta } from "@/utils/coverage";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import CoveragePicker from "@/components/CoveragePicker.vue";

const route = useRoute();
const router = useRouter();
const catalog = useCatalogStore();
const session = useSessionStore();
const booking = useBookingStore();
const ui = useUiStore();
const theme = computed(() =>
  catalog.themes.find((item) => item.id === String(route.params.id))
);
const hospital = computed(() =>
  theme.value ? catalog.hospitalById(theme.value.hospitalId) : null
);
const draft = reactive({
  ...(theme.value || {}),
  coverageLabels: [...(theme.value?.coverageLabels || [])],
  topics: (theme.value?.topics || []).map((topic) => ({
    ...topic,
    coverageLabels: [...(topic.coverageLabels || [])]
  }))
});
const doctorOptions = computed(() => {
  if (!theme.value) return [];
  return catalog.publishedExperts.filter(
    (expert) =>
      expert.hospitalId === theme.value.hospitalId &&
      expert.services.includes("讲座")
  );
});

function headline(value) {
  return String(value || "").replace(/^[（(][^）)]+[）)]\s*/, "");
}

function expertOf(topic) {
  return catalog.expertById(topic.expertId);
}

function onExpertChange(topic) {
  const expert = expertOf(topic);
  if (expert && !topic.dept) topic.dept = expert.dept;
}

function addTopic() {
  draft.topics.push({
    id: `topic-${Date.now()}`,
    dept: "",
    title: "",
    expertId: "",
    professionalTitle: "",
    coverage: "",
    coverageLabels: [...draft.coverageLabels],
    active: true
  });
}

function removeTopic(index) {
  draft.topics.splice(index, 1);
}

async function save() {
  if (!draft.season?.trim()) return ui.error("请填写时令名称。");
  if (!draft.focus?.trim()) return ui.error("请填写本月焦点。");
  if (!draft.coverageLabels.length) return ui.error("请至少添加一个覆盖城市。");
  if (!draft.topics.length) return ui.error("请至少添加一个讲座课题。");
  for (const [index, topic] of draft.topics.entries()) {
    if (!topic.title?.trim()) return ui.error(`课题 ${index + 1} 请填写讲座主题。`);
    if (!topic.dept?.trim()) return ui.error(`课题 ${index + 1} 请填写科室/病种。`);
    if (!topic.expertId) return ui.error(`课题 ${index + 1} 请选择主讲专家。`);
    const expert = expertOf(topic);
    if (!expert?.services.includes("讲座")) {
      return ui.error(`课题 ${index + 1} 所选专家不提供讲座服务。`);
    }
    topic.coverageLabels = [...draft.coverageLabels];
    topic.professionalTitle = expert?.deptTitle || "";
  }
  const saved = await catalog.saveTheme({
    ...draft,
    hospitalId: theme.value.hospitalId,
    month: theme.value.month,
    active: true
  });
  if (!saved) return ui.error("时令主题保存失败，请稍后重试。");
  booking.logOperation("保存时令主题", `${hospital.value?.name} · ${theme.value.month}月`, {
    entityType: "theme",
    entityId: saved.id,
    hospitalId: theme.value.hospitalId
  });
  ui.success("时令主题已保存");
}

function goBack() {
  router.push("/admin/themes");
}
</script>
