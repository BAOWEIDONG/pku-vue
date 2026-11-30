<template>
  <Teleport to="body">
    <div
      v-if="modelValue && theme"
      class="sheet-backdrop"
      @mousedown.self="close"
    >
      <section
        class="sheet theme-editor-sheet"
        :class="{ 'is-readonly': isReadonly }"
        role="dialog"
        aria-modal="true"
        aria-label="时令主题配置"
        @touchstart.passive="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
      >
        <div class="sheet__grabber"></div>
        <div class="sheet__bar">
          <div>
            <h2>{{ theme.month }}月 · 时令主题</h2>
            <p>{{ hospital?.name }}</p>
          </div>
          <button class="sheet__close" type="button" aria-label="关闭" @click="close">
            <AppIcon name="x" :size="16" />
          </button>
        </div>
        <div class="sheet__body">
          <fieldset class="sheet-readonly-fieldset" :disabled="isReadonly">
          <div class="sheet-pad">
            <div v-if="isReadonly" class="readonly-note">
              <AppIcon name="shield" :size="14" />
              只读查看：可浏览时令主题与课题配置，不能修改或保存。
            </div>
            <div class="theme-editor-cover">
              <img :src="assetUrl(theme.image)" :alt="`${theme.month}月主题封面`" decoding="async" />
              <div>
                <strong>{{ theme.month }}月时令主题</strong>
                <small>月封面由系统统一维护，内容可配置</small>
              </div>
            </div>

            <div class="field-row">
              <div class="field">
                <label>时令名称</label>
                <input v-model.trim="draft.season" type="text" />
              </div>
              <div class="field">
                <label>关注重点</label>
                <input v-model.trim="draft.focus" type="text" />
              </div>
            </div>

            <div class="field">
              <label>主题介绍</label>
              <textarea
                v-model.trim="draft.intro"
                class="textarea--tall"
                placeholder="填写主题介绍、活动价值与讲座方向"
              ></textarea>
            </div>

            <div class="field-row">
              <div class="field">
                <label>本月关注疾病</label>
                <textarea v-model.trim="draft.diseases"></textarea>
              </div>
              <div class="field">
                <label>适合行业</label>
                <textarea v-model.trim="draft.industries"></textarea>
              </div>
            </div>

            <div class="field">
              <label>
                讲座课题与履约配置
                <span>课题、主讲专家、履约地按课题独立保存</span>
              </label>
              <div class="theme-topic-editor">
                <div
                  v-for="(topic, index) in draft.topics"
                  :key="topic.id"
                  class="theme-topic-edit"
                >
                  <div class="theme-topic-edit__top">
                    <span>课题 {{ index + 1 }}</span>
                    <button
                      type="button"
                      :aria-label="`删除课题${index + 1}`"
                      @click="removeTopic(index)"
                    >
                      <AppIcon name="trash" :size="12" />
                    </button>
                  </div>
                  <input
                    v-model.trim="topic.title"
                    type="text"
                    placeholder="填写讲座主题"
                  />
                  <div class="field-row theme-topic-expert-row">
                    <div class="field">
                      <label>科室 / 病种</label>
                      <AppSelect
                        v-model="topic.dept"
                        :options="departmentOptions"
                        title="选择科室 / 病种"
                      />
                    </div>
                    <ExpertSelect
                      v-model="topic.expertId"
                      :experts="doctorOptions"
                      label="主讲专家"
                      placeholder="搜索并选择本院讲座专家"
                      @change="onExpertChange(topic)"
                    />
                  </div>
                  <div class="theme-topic-coverage">
                    <div class="theme-topic-coverage__head">
                      <span>课题履约地 <em>*</em></span>
                      <small>省市级联 · 可多选</small>
                    </div>
                    <div class="theme-city-chips theme-topic-city-chips">
                      <span
                        v-for="label in topic.coverageLabels"
                        :key="label"
                      >
                        <AppIcon name="location" :size="11" />
                        {{ coverageLabel(label) }}
                        <button
                          type="button"
                          :aria-label="`移除${label}`"
                          @click="removeTopicCoverage(topic, label)"
                        >
                          <AppIcon name="x" :size="10" />
                        </button>
                      </span>
                      <em v-if="!topic.coverageLabels.length">请至少选择一个履约地</em>
                    </div>
                    <div class="theme-topic-city-controls">
                      <div class="field-row">
                        <div class="field">
                          <label>省份</label>
                          <AppSelect
                            v-model="coverageState[topic.id].province"
                            :options="coverageProvinces"
                            title="选择省份"
                            :disabled="isTopicNationwide(topic)"
                            @change="onCoverageProvinceChange(topic)"
                          />
                        </div>
                        <div class="field">
                          <label>城市</label>
                          <AppSelect
                            v-model="coverageState[topic.id].city"
                            :options="topicCityOptions(topic)"
                            title="选择课题履约城市"
                            :disabled="isTopicNationwide(topic)"
                            @change="addTopicCoverage(topic)"
                          />
                        </div>
                      </div>
                      <p v-if="isTopicNationwide(topic)" class="field-help">
                        已选择全国，省市选择已锁定；取消全国后可改为指定省市。
                      </p>
                      <div class="theme-topic-city-actions">
                        <button
                          class="coverage-national"
                          :class="{ 'is-active': topic.coverageLabels.includes('全国') }"
                          type="button"
                          @click="toggleTopicNationwide(topic)"
                        >
                          <span class="coverage-national__icon">
                            <AppIcon name="location" :size="12" />
                          </span>
                          <span><strong>全国</strong><small>不限城市</small></span>
                          <span class="coverage-national__check">
                            <AppIcon name="check" :size="10" />
                          </span>
                        </button>
                        <button
                          class="theme-topic-coverage__from-expert"
                          type="button"
                          :disabled="!expertOf(topic)"
                          @click="useExpertCoverage(topic)"
                        >
                          <AppIcon name="sparkles" :size="11" />
                          使用专家履约地
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <button class="theme-add-topic" type="button" @click="addTopic">
                <AppIcon name="plus" :size="12" />
                添加讲座课题
              </button>
            </div>
            <p class="field-help">
              每个课题独立配置主讲专家与履约城市；切换专家后可一键套用该专家的履约范围。机构端只展示当前城市在课题履约地内的主题，不在范围内的城市不展示、也不能预约。
            </p>
          </div>
          </fieldset>
        </div>
        <div class="sheet__footer">
          <template v-if="!isReadonly">
            <button class="btn btn--ghost" type="button" @click="restore">恢复默认</button>
            <button class="btn btn--primary" type="button" :disabled="saving" @click="save">
              {{ saving ? "保存中…" : "保存主题" }}
            </button>
          </template>
          <button v-else class="btn btn--primary" type="button" @click="close">关闭</button>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from "vue";
import { getChinaCities } from "@/data/bootstrap";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { assetUrl } from "@/utils/assets";
import {
  addExclusiveCoverage,
  isNationwideCoverage,
  normalizeExclusiveCoverage
} from "@/utils/coverage";
import { useSheetDrag } from "@/composables/useSheetDrag";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/bodyLock";
import AppIcon from "@/components/AppIcon.vue";
import ExpertSelect from "@/components/ExpertSelect.vue";
import AppSelect from "@/components/AppSelect.vue";

const props = defineProps({
  modelValue: Boolean,
  themeId: { type: String, default: "" }
});
const emit = defineEmits(["update:modelValue", "saved"]);

const catalog = useCatalogStore();
const booking = useBookingStore();
const session = useSessionStore();
const ui = useUiStore();
const cityData = getChinaCities();
const coverageProvinces = Object.keys(cityData);
const departmentOptions = [
  "心血管",
  "呼吸科",
  "内科",
  "内分泌",
  "肾病",
  "感染肝病",
  "肿瘤",
  "临床营养",
  "全科",
  "健康管理",
  "老年科",
  "骨科",
  "康复科",
  "中医科",
  "心理",
  "睡眠",
  "神经内科",
  "急诊急救",
  "皮肤医美",
  "烧伤科",
  "妇科",
  "儿科",
  "其他"
];
const saving = ref(false);
const isReadonly = computed(() => !session.canEditAdmin);
const draft = reactive({
  season: "",
  focus: "",
  intro: "",
  diseases: "",
  industries: "",
  topics: []
});
const coverageState = reactive({});
const theme = computed(() =>
  catalog.themes.find((item) => item.id === String(props.themeId || ""))
);
const hospital = computed(() =>
  theme.value ? catalog.hospitalById(theme.value.hospitalId) : null
);
const doctorOptions = computed(() => {
  if (!theme.value) return [];
  return catalog.publishedExperts.filter(
    (expert) =>
      expert.hospitalId === theme.value.hospitalId &&
      expert.services?.includes("讲座")
  );
});
const { onTouchStart, onTouchMove, onTouchEnd } = useSheetDrag(close, {
  autoLock: false
});
let bodyLocked = false;

watch(
  () => props.modelValue,
  (open) => {
    if (open === bodyLocked) return;
    bodyLocked = open;
    if (open) lockBodyScroll();
    else unlockBodyScroll();
  },
  { immediate: true }
);

watch(
  () => [props.modelValue, props.themeId],
  ([open]) => {
    if (open) restore();
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  if (bodyLocked) unlockBodyScroll();
});

function restore() {
  if (!theme.value) return;
  const source = theme.value;
  draft.season = source.season || "";
  draft.focus = source.focus || "";
  draft.intro = source.intro || "";
  draft.diseases = source.diseases || "";
  draft.industries = source.industries || "";
  draft.topics = (source.topics || []).map((topic, index) => ({
    ...topic,
    id: topic.id || `topic-${Date.now()}-${index}`,
    coverageLabels: normalizeExclusiveCoverage(
      topic.coverageLabels || (topic.coverage ? [topic.coverage] : [])
    )
  }));
  if (!draft.topics.length) addTopic();
  draft.topics.forEach((topic) => ensureCoverageState(topic));
}

function close() {
  emit("update:modelValue", false);
}

function citiesOf(province) {
  return cityData[province] || [];
}

function topicCityOptions(topic) {
  const province = coverageState[topic.id]?.province || "";
  return [
    { value: "__province__", label: `全省（${province || "当前省"}）` },
    ...citiesOf(province).map((item) => ({ value: item, label: item }))
  ];
}

function ensureCoverageState(topic) {
  if (coverageState[topic.id]) return;
  const hospitalProvince = hospital.value?.province || "北京市";
  coverageState[topic.id] = {
    province: coverageProvinces.includes(hospitalProvince)
      ? hospitalProvince
      : coverageProvinces.find((item) =>
          item.startsWith(hospitalProvince.replace(/[省市]$/, ""))
        ) || "北京市",
    city: ""
  };
}

function expertOf(topic) {
  return catalog.expertById(topic.expertId);
}

function onExpertChange(topic) {
  const expert = expertOf(topic);
  if (expert && !topic.dept) topic.dept = expert.dept;
}

function addTopic() {
  const topic = {
    id: `topic-${Date.now()}-${draft.topics.length}`,
    dept: "内科",
    title: "",
    expertId: "",
    professionalTitle: "",
    coverage: "",
    coverageLabels: [],
    active: true
  };
  draft.topics.push(topic);
  ensureCoverageState(topic);
}

function removeTopic(index) {
  const [removed] = draft.topics.splice(index, 1);
  if (removed) delete coverageState[removed.id];
}

function onCoverageProvinceChange(topic) {
  coverageState[topic.id].city =
    citiesOf(coverageState[topic.id].province)[0] || "";
}

function addTopicCoverage(topic) {
  const state = coverageState[topic.id];
  const value = state.city === "__province__" ? state.province : state.city;
  if (isTopicNationwide(topic) || !value) return;
  topic.coverageLabels = addExclusiveCoverage(topic.coverageLabels, value);
  state.city = "";
}

function removeTopicCoverage(topic, label) {
  topic.coverageLabels = topic.coverageLabels.filter((item) => item !== label);
}

function toggleTopicNationwide(topic) {
  topic.coverageLabels = topic.coverageLabels.includes("全国")
    ? []
    : ["全国"];
}

function isTopicNationwide(topic) {
  return isNationwideCoverage(topic.coverageLabels);
}

function useExpertCoverage(topic) {
  const expert = expertOf(topic);
  if (!expert) return;
  const coverage = expert.coverageCities?.length
    ? expert.coverageCities
    : [expert.coverage || "全国"];
  topic.coverageLabels = normalizeExclusiveCoverage(coverage);
}

function coverageLabel(value) {
  return coverageProvinces.includes(value) ? `${value}（全省）` : value;
}

async function save() {
  if (!draft.season?.trim()) return ui.error("请填写时令名称。");
  if (!draft.focus?.trim()) return ui.error("请填写关注重点。");
  if (!draft.topics.length) return ui.error("请至少添加一个讲座课题。");
  for (const [index, topic] of draft.topics.entries()) {
    if (!topic.title?.trim()) return ui.error(`课题 ${index + 1} 请填写讲座主题。`);
    if (!topic.dept?.trim()) return ui.error(`课题 ${index + 1} 请填写科室/病种。`);
    if (!topic.expertId) return ui.error(`课题 ${index + 1} 请选择主讲专家。`);
    const expert = expertOf(topic);
    if (!expert?.services?.includes("讲座")) {
      return ui.error(`课题 ${index + 1} 所选专家不提供讲座服务。`);
    }
    if (!topic.coverageLabels?.length) {
      return ui.error(`课题 ${index + 1} 请至少配置一个履约城市。`);
    }
    topic.coverageLabels = normalizeExclusiveCoverage(topic.coverageLabels);
    topic.coverage = topic.coverageLabels.join(" / ");
    topic.professionalTitle = expert?.deptTitle || "";
  }
  saving.value = true;
  const coverageLabels = [
    ...new Set(draft.topics.flatMap((topic) => topic.coverageLabels || []))
  ];
  const saved = await catalog.saveTheme({
    ...draft,
    coverageLabels,
    hospitalId: theme.value.hospitalId,
    month: theme.value.month,
    active: true
  });
  saving.value = false;
  if (!saved) return ui.error("时令主题保存失败，请稍后重试。");
  booking.logOperation(
    "保存时令主题",
    `${hospital.value?.name} · ${theme.value.month}月`,
    {
      entityType: "theme",
      entityId: saved.id,
      hospitalId: theme.value.hospitalId
    }
  );
  ui.success("时令主题已保存");
  emit("saved", saved);
  close();
}
</script>

<style scoped>
.sheet-readonly-fieldset {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.readonly-note {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding: 10px 12px;
  border: 1px solid rgba(44, 95, 160, 0.16);
  border-radius: 12px;
  color: #325173;
  background: #f1f6fd;
  font-size: 12px;
  line-height: 1.5;
}

.theme-topic-edit .theme-topic-expert-row {
  align-items: end;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
}

.theme-topic-edit .theme-topic-expert-row .field > label {
  display: none;
}

.theme-topic-edit :deep(.expert-select) {
  margin-top: 6px;
}

.theme-topic-edit :deep(.expert-select > span:first-child) {
  display: none;
}

.theme-topic-edit :deep(.expert-select__control) {
  height: 40px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #f6f8fc;
}

.theme-topic-edit :deep(.expert-select__control > img) {
  width: 24px;
  height: 24px;
  border-radius: 7px;
}

.theme-topic-edit :deep(.expert-select__control strong) {
  font-size: 10px;
}

.theme-topic-edit :deep(.expert-select__control small) {
  display: none;
}
</style>
