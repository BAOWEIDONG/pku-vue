<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      class="sheet-backdrop"
      @mousedown.self="close"
    >
      <section
        class="sheet doctor-editor-sheet"
        :class="{ 'is-readonly': isReadonly }"
        role="dialog"
        aria-modal="true"
        aria-label="专家资料"
        @touchstart.passive="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
      >
        <div class="sheet__grabber"></div>
        <div class="sheet__bar">
          <div>
            <h2>{{ isNew ? "新增专家" : "编辑专家" }}</h2>
            <p>字段参考院方专家整理表</p>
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
              只读查看：可浏览专家资料，不能修改、上传或保存。
            </div>
            <div class="doctor-photo-editor">
              <img :src="avatarPreview" alt="专家头像预览" decoding="async" />
              <div>
                <strong>专家头像</strong>
                <p>可上传照片；未上传时使用默认医疗头像。</p>
                <div class="doctor-photo-editor__actions">
                  <label class="btn btn--ghost btn--sm">
                    上传照片
                    <input type="file" accept="image/*" hidden @change="uploadPhoto" />
                  </label>
                  <button class="btn btn--ghost btn--sm" type="button" @click="resetPhoto">
                    使用默认头像
                  </button>
                </div>
              </div>
            </div>

            <div class="avatar-picker">
              <button
                v-for="item in avatarOptions"
                :key="item.id"
                type="button"
                :class="{ 'is-active': avatarChoice === item.id }"
                @click="chooseAvatar(item)"
              >
                {{ item.label }}
              </button>
            </div>

            <div class="field-row">
              <div class="field">
                <label>姓名 <em>*</em></label>
                <input v-model.trim="form.name" type="text" placeholder="专家姓名" />
              </div>
              <div class="field">
                <label>性别</label>
                <AppSelect
                  v-model="form.gender"
                  :options="genderOptions"
                  title="选择性别"
                />
              </div>
            </div>

            <div class="field-row">
              <div class="field">
                <label>履约机构 <em>*</em></label>
                <AppSelect
                  v-model="form.hospitalId"
                  :options="hospitalOptions"
                  placeholder="请选择履约机构"
                  title="选择履约机构"
                  :disabled="!session.isSuperadmin"
                  @change="onHospitalChange"
                />
                <span class="field-help">医院运营仅可维护本院专家。</span>
              </div>
              <div class="field">
                <label>专家层级</label>
                <AppSelect
                  v-model="form.tier"
                  :options="tierOptions"
                  title="选择专家层级"
                  @change="onTierChange"
                />
              </div>
            </div>

            <div class="field">
              <label>科室 / 任职 <em>*</em></label>
              <input
                v-model.trim="form.deptTitle"
                type="text"
                placeholder="如：心血管内科主任医师"
              />
            </div>

            <div class="field">
              <label>科室方向</label>
              <AppSelect
                v-model="form.dept"
                :options="departmentOptions"
                title="选择科室方向"
              />
            </div>

            <div class="field">
              <label>服务类型</label>
              <div class="choice-grid choice-grid--three">
                <button
                  v-for="item in SERVICES"
                  :key="item.id"
                  class="choice-tile"
                  :class="{ 'is-active': form.services.includes(item.id) }"
                  type="button"
                  @click="toggleService(item.id)"
                >
                  {{ item.label }}
                </button>
              </div>
              <span class="field-help">
                月令讲座在「时令主题」中按课题绑定；已绑定讲师的专家不能直接取消讲座服务或停用。
              </span>
            </div>

            <div class="field">
              <label>履约城市 <em>*</em> <span>可多选</span></label>
              <div class="theme-city-editor doctor-coverage-editor">
                <div class="theme-city-chips">
                  <span v-for="item in form.coverageCities" :key="item">
                    <AppIcon name="location" :size="11" />
                    {{ coverageLabel(item) }}
                    <button type="button" :aria-label="`移除${item}`" @click="removeCoverage(item)">
                      <AppIcon name="x" :size="10" />
                    </button>
                  </span>
                  <em v-if="!form.coverageCities.length">请选择至少一个履约城市</em>
                </div>
                <div class="doctor-coverage-controls">
                  <button
                    class="coverage-national"
                    :class="{ 'is-active': form.coverageCities.includes('全国') }"
                    type="button"
                    @click="toggleNationwide"
                  >
                    <span class="coverage-national__icon">
                      <AppIcon name="location" :size="14" />
                    </span>
                    <span>
                      <strong>全国（不限城市）</strong>
                      <small>覆盖全国任意履约城市</small>
                    </span>
                    <span class="coverage-national__check">
                      <AppIcon name="check" :size="12" />
                    </span>
                  </button>
                  <div class="field-row doctor-coverage-picker">
                    <div class="field">
                      <label>省份</label>
                      <AppSelect
                        v-model="coverageProvince"
                        :options="coverageProvinces"
                        title="选择省份"
                        :disabled="isNationwide"
                        @change="onCoverageProvinceChange"
                      />
                    </div>
                    <div class="field">
                      <label>城市</label>
                      <AppSelect
                        v-model="coverageCity"
                        :options="coverageCityOptions"
                        placeholder="选择城市"
                        title="选择履约城市"
                        :disabled="isNationwide"
                        @change="addCoverageCity"
                      />
                    </div>
                  </div>
                  <span v-if="isNationwide" class="field-help">
                    已选择全国，省市选择已锁定；取消全国后可改为指定省市。
                  </span>
                  <span v-else class="field-help">
                    先选省份再选城市，选中城市后自动加入。支持选择整省，选择后该省所有城市都会匹配。
                  </span>
                </div>
              </div>
            </div>

            <div class="field">
              <label>擅长 / 专业优势 <em>*</em></label>
              <textarea
                v-model.trim="form.specialty"
                placeholder="填写专家擅长方向"
              ></textarea>
            </div>

            <div class="field">
              <label>简介 / 履历 <em>*</em></label>
              <textarea
                v-model.trim="form.intro"
                class="textarea--tall"
                placeholder="填写学术任职、履历与临床经验"
              ></textarea>
            </div>

            <div class="field-row expert-policy-fields">
              <div class="field">
                <label>预约提前期（天） <em>*</em></label>
                <div class="day-input">
                  <input
                    v-model.number="form.leadDays"
                    type="number"
                    inputmode="numeric"
                    step="1"
                    :min="tierMeta(form.tier).leadDays"
                    placeholder="请输入天数"
                  />
                  <span>天</span>
                </div>
                <span class="field-help">
                  可约日期从今天加该天数开始，最低
                  {{ tierMeta(form.tier).leadDays }} 天，可直接填写整数。
                </span>
              </div>
              <div class="field">
                <label>取消号源提前期（天） <em>*</em></label>
                <div class="day-input">
                  <input
                    v-model.number="form.cancelDays"
                    type="number"
                    inputmode="numeric"
                    step="1"
                    :min="tierMeta(form.tier).cancelDays"
                    :max="form.leadDays"
                    placeholder="请输入天数"
                  />
                  <span>天</span>
                </div>
                <span class="field-help">
                  活动前少于该天数时不可取消，最低
                  {{ tierMeta(form.tier).cancelDays }} 天，且不能大于预约提前期。
                </span>
              </div>
            </div>

            <label class="switch-row">
              <span>
                <strong>在机构端显示</strong>
                <small>关闭后机构端不再展示该专家</small>
              </span>
              <input v-model="form.published" type="checkbox" />
            </label>
          </div>
          </fieldset>
        </div>
        <div class="sheet__footer">
          <template v-if="!isReadonly">
            <button class="btn btn--ghost" type="button" @click="close">取消</button>
            <button class="btn btn--primary" type="button" :disabled="saving" @click="save">
              {{ saving ? "保存中…" : "保存专家" }}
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
import { SERVICES } from "@/constants";
import { getChinaCities } from "@/data/bootstrap";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { assetUrl } from "@/utils/assets";
import {
  addExclusiveCoverage,
  isNationwideCoverage,
  normalizeExclusiveCoverage,
  tierMeta
} from "@/utils/coverage";
import {
  expertCancelDays,
  expertLeadDays,
  validateExpertDaySettings
} from "@/utils/expert";
import { compressImage } from "@/utils/image";
import { useSheetDrag } from "@/composables/useSheetDrag";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/bodyLock";
import AppIcon from "@/components/AppIcon.vue";
import AppSelect from "@/components/AppSelect.vue";

const props = defineProps({
  modelValue: Boolean,
  expertId: { type: String, default: "" }
});
const emit = defineEmits(["update:modelValue", "saved"]);

const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const cityData = getChinaCities();
const coverageProvinces = Object.keys(cityData);
const avatarOptions = [
  { id: "neutral", label: "中性头像", gender: "neutral", senior: false },
  { id: "male", label: "男医生", gender: "male", senior: false },
  { id: "female", label: "女医生", gender: "female", senior: false },
  { id: "male-senior", label: "资深男医生", gender: "male", senior: true },
  { id: "female-senior", label: "资深女医生", gender: "female", senior: true }
];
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
const coverageProvince = ref("北京市");
const coverageCity = ref("");
const form = reactive(createBlank());
const genderOptions = [
  { value: "neutral", label: "未设置（中性头像）" },
  { value: "male", label: "男" },
  { value: "female", label: "女" }
];
const tierOptions = [
  { value: "elite", label: "大咖医生" },
  { value: "director", label: "主任专家" },
  { value: "specialist", label: "专业医生" }
];
const hospitalOptions = computed(() =>
  catalog.activeHospitals.map((hospital) => ({
    value: hospital.id,
    label: hospital.name
  }))
);
const isNew = computed(() => !form.id);
const isReadonly = computed(() => !session.canEditAdmin);
const existing = computed(() =>
  props.expertId ? catalog.expertById(String(props.expertId)) : null
);
const coverageCities = computed(() => cityData[coverageProvince.value] || []);
const isNationwide = computed(() =>
  isNationwideCoverage(form.coverageCities)
);
const coverageCityOptions = computed(() => [
  {
    value: "__province__",
    label: `全省（${coverageProvince.value || "当前省"}）`
  },
  ...coverageCities.value.map((item) => ({ value: item, label: item }))
]);
const avatarPreview = computed(() => {
  if (form.photoData) return form.photoData;
  if (form.photo) return assetUrl(form.photo);
  return assetUrl(defaultAvatarPath(form.gender, form.senior));
});
const avatarChoice = computed(() => {
  if (form.photoData || form.photo) return "";
  if (form.gender === "male") return form.senior ? "male-senior" : "male";
  if (form.gender === "female") return form.senior ? "female-senior" : "female";
  return "neutral";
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
  () => [props.modelValue, props.expertId],
  ([open]) => {
    if (!open) return;
    Object.assign(form, createBlank(existing.value));
    const province = catalog.hospitalById(form.hospitalId)?.province || "北京市";
    coverageProvince.value = coverageProvinces.includes(province)
      ? province
      : coverageProvinces.find((item) =>
          item.startsWith(province.replace(/[省市]$/, ""))
        ) || "北京市";
    coverageCity.value = cityData[coverageProvince.value]?.[0] || "";
  },
  { immediate: true }
);

function createBlank(expert = null) {
  const defaultHospitalId =
    session.isSuperadmin
      ? catalog.adminScopeFor("AdminExperts")
      : session.adminHospitalId;
  const photo = expert?.photo || "";
  return {
    id: expert?.id || "",
    name: expert?.name || "",
    gender: expert?.gender || "neutral",
    senior: Boolean(expert?.senior),
    hospitalId: expert?.hospitalId || defaultHospitalId || "",
    tier: expert?.tier || "specialist",
    dept: expert?.dept || "内科",
    deptTitle: expert?.deptTitle || "",
    services: [...(expert?.services || ["讲座"])],
    coverageCities: normalizeExclusiveCoverage(
      expert
        ? [
          ...(expert.coverageCities ||
            (expert.coverage ? [expert.coverage] : []))
        ]
        : ["全国"]
    ),
    specialty: expert?.specialty || "",
    intro: expert?.intro || "",
    leadDays: expertLeadDays(expert || { tier: "specialist" }),
    cancelDays: expertCancelDays(expert || { tier: "specialist" }),
    profileUrl: expert?.profileUrl || "",
    published: expert?.published !== false,
    photo,
    photoData: expert?.photoData || "",
    photoCard: expert?.photoCard || "",
    photoDetail: expert?.photoDetail || "",
    avatar: expert?.avatar || ""
  };
}

onBeforeUnmount(() => {
  if (bodyLocked) unlockBodyScroll();
});

function defaultAvatarPath(gender, senior) {
  if (gender === "female") {
    return senior
      ? "assets/avatars/doctor-female-senior.svg"
      : "assets/avatars/doctor-female.svg";
  }
  if (gender === "male") {
    return senior
      ? "assets/avatars/doctor-male-senior.svg"
      : "assets/avatars/doctor-male.svg";
  }
  return "assets/avatars/doctor-neutral.svg";
}

function close() {
  emit("update:modelValue", false);
}

function onHospitalChange() {
  const hospital = catalog.hospitalById(form.hospitalId);
  if (!hospital) return;
  const nextProvince = coverageProvinces.includes(hospital.province)
    ? hospital.province
    : coverageProvinces.find((item) =>
        item.startsWith(hospital.province?.replace(/[省市]$/, "") || "")
      );
  if (nextProvince) {
    coverageProvince.value = nextProvince;
    coverageCity.value = cityData[nextProvince]?.[0] || "";
  }
}

function onTierChange() {
  const meta = tierMeta(form.tier);
  form.leadDays = Math.max(
    meta.leadDays,
    Number(form.leadDays) || meta.leadDays
  );
  form.cancelDays = Math.min(
    form.leadDays,
    Math.max(meta.cancelDays, Number(form.cancelDays) || meta.cancelDays)
  );
}

function toggleService(id) {
  if (form.services.includes(id)) {
    form.services = form.services.filter((item) => item !== id);
  } else {
    form.services = [...form.services, id];
  }
}

function chooseAvatar(item) {
  form.gender = item.gender;
  form.senior = item.senior;
  form.photo = "";
  form.photoData = "";
  form.photoCard = "";
  form.photoDetail = "";
}

function resetPhoto() {
  form.photo = "";
  form.photoData = "";
  form.photoCard = "";
  form.photoDetail = "";
}

async function uploadPhoto(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    form.photoData = await compressImage(file, {
      maxWidth: 640,
      maxHeight: 900,
      quality: 0.84
    });
    ui.success("专家照片已压缩并载入");
  } catch (error) {
    ui.error(error.message);
  }
}

function coverageLabel(value) {
  return coverageProvinces.includes(value) ? `${value}（全省）` : value;
}

function onCoverageProvinceChange() {
  coverageCity.value = coverageCities.value[0] || "";
}

function addCoverageCity() {
  if (isNationwide.value || !coverageCity.value) return;
  const value =
    coverageCity.value === "__province__"
      ? coverageProvince.value
      : coverageCity.value;
  form.coverageCities = addExclusiveCoverage(form.coverageCities, value);
  coverageCity.value = "";
}

function removeCoverage(value) {
  form.coverageCities = form.coverageCities.filter((item) => item !== value);
}

function toggleNationwide() {
  form.coverageCities = form.coverageCities.includes("全国") ? [] : ["全国"];
}

function validate() {
  if (!form.name) return "请填写专家姓名。";
  if (!form.hospitalId) return "请选择履约机构。";
  if (!form.deptTitle) return "请填写科室/任职。";
  if (!form.services.length) return "请至少选择一种服务类型。";
  if (!form.coverageCities.length) return "请至少选择一个可履约属地。";
  if (!form.specialty) return "请填写擅长/专业优势。";
  if (!form.intro) return "请填写简介/履历。";
  return validateExpertDaySettings(
    form.tier,
    form.leadDays,
    form.cancelDays
  );
}

async function save() {
  const message = validate();
  if (message) {
    ui.error(message);
    return;
  }
  form.coverageCities = normalizeExclusiveCoverage(form.coverageCities);
  form.leadDays = Number(form.leadDays);
  form.cancelDays = Number(form.cancelDays);
  saving.value = true;
  const hospital = catalog.hospitalById(form.hospitalId);
  const fallback = defaultAvatarPath(form.gender, form.senior);
  const saved = await catalog.saveExpert({
    ...form,
    hospital: hospital?.name || "",
    region: hospital?.province || "",
    avatar: form.photoData || form.photo || fallback,
    photo: form.photoData || form.photo || fallback,
    photoCard: form.photoCard || form.photoData || form.photo || "",
    photoDetail: form.photoDetail || form.photoData || form.photo || "",
    coverageRegions: [...form.coverageCities],
    coverage:
      form.coverageCities.length === 1
        ? form.coverageCities[0]
        : `${form.coverageCities.length} 个属地`
  });
  saving.value = false;
  if (!saved) {
    ui.error("专家保存失败，请稍后重试。");
    return;
  }
  ui.success(isNew.value ? "专家已新增" : "专家资料已更新");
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

.expert-policy-fields {
  align-items: start;
}

.day-input {
  display: flex;
  align-items: center;
  min-height: 44px;
  border: 1px solid var(--line, rgba(30, 63, 102, 0.14));
  border-radius: 12px;
  background: var(--surface, #fff);
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.day-input:focus-within {
  border-color: var(--brand, #1f4e79);
  box-shadow: 0 0 0 3px rgba(31, 78, 121, 0.09);
}

.day-input input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  box-shadow: none;
}

.day-input span {
  flex: none;
  padding-right: 13px;
  color: #64748b;
  font-size: 12px;
}
</style>
