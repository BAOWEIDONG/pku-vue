<template>
  <div class="screen admin-expert-editor">
    <PageHeader
      :title="isNew ? '新增专家' : '编辑专家'"
      eyebrow="专家信息表字段"
      subtitle="服务类型、履约属地与号源将用于客户端严格筛选"
      fallback="/admin/experts"
    />
    <section class="expert-editor-photo section-gutter">
      <div class="expert-editor-photo__image">
        <img :src="avatarPreview" alt="专家头像" />
        <span class="tier-tag" :class="`tier-tag--${form.tier}`">{{ tierMeta(form.tier).short }}</span>
      </div>
      <div>
        <strong>专家照片</strong>
        <p>建议上传竖版半身照；未上传时按性别使用医疗头像。</p>
        <label class="upload-button">
          <input type="file" accept="image/*" @change="uploadPhoto" />
          <AppIcon name="image" :size="16" />
          上传并压缩
        </label>
        <button v-if="form.photoData || form.photo" type="button" class="text-link text-link--danger" @click="resetPhoto">
          恢复默认头像
        </button>
      </div>
    </section>
    <section class="form-section-card section-gutter">
      <h2>基本信息</h2>
      <div class="form-grid-2">
        <label class="form-field">
          <span>姓名 <em>*</em></span>
          <input v-model.trim="form.name" placeholder="请输入专家姓名" />
        </label>
        <label class="form-field">
          <span>专家层级 <em>*</em></span>
          <span class="form-select">
            <select v-model="form.tier">
              <option value="specialist">专业医生</option>
              <option value="director">主任专家</option>
              <option value="elite">大咖医生</option>
            </select>
            <AppIcon name="chevronDown" :size="14" />
          </span>
        </label>
      </div>
      <div class="form-grid-2">
        <label class="form-field">
          <span>性别</span>
          <span class="form-select">
            <select v-model="form.gender">
              <option value="neutral">未设置（中性头像）</option>
              <option value="male">男</option>
              <option value="female">女</option>
            </select>
            <AppIcon name="chevronDown" :size="14" />
          </span>
        </label>
        <label class="form-field">
          <span>履约机构 <em>*</em></span>
          <span class="form-select">
            <select v-model="form.hospitalId" :disabled="!session.isSuperadmin" @change="onHospitalChange">
              <option value="" disabled>请选择履约机构</option>
              <option v-for="item in catalog.activeHospitals" :key="item.id" :value="item.id">{{ item.name }}</option>
            </select>
            <AppIcon name="chevronDown" :size="14" />
          </span>
        </label>
      </div>
      <div class="form-grid-2">
        <label class="form-field">
          <span>科室方向 <em>*</em></span>
          <input v-model.trim="form.dept" placeholder="如：心血管、骨科、全科" />
        </label>
        <label class="form-field">
          <span>科室 / 任职 <em>*</em></span>
          <input v-model.trim="form.deptTitle" placeholder="如：副院长、主任医师" />
        </label>
      </div>
      <div class="form-field">
        <span>服务类型 <em>*</em></span>
        <div class="service-checkbox-grid">
          <label v-for="item in SERVICES" :key="item.id" :class="{ 'is-active': form.services.includes(item.id) }">
            <input v-model="form.services" type="checkbox" :value="item.id" />
            <AppIcon :name="item.id === '讲座' ? 'sparkles' : item.id === '健康咨询' ? 'shield' : 'file'" :size="18" />
            <span><strong>{{ item.label }}</strong><small>{{ item.desc }}</small></span>
          </label>
        </div>
      </div>
      <label class="form-field">
        <span>预约提前期</span>
        <span class="form-select">
          <select v-model.number="form.leadDays">
            <option :value="30">30 天（大咖）</option>
            <option :value="14">14 天（主任）</option>
            <option :value="7">7 天（专业）</option>
          </select>
          <AppIcon name="chevronDown" :size="14" />
        </span>
      </label>
    </section>
    <section class="form-section-card section-gutter">
      <h2>可履约属地 <em>*</em></h2>
      <CoveragePicker
        v-model="form.coverageCities"
        :default-province="defaultCoverageProvince"
      />
    </section>
    <section class="form-section-card section-gutter">
      <h2>专业介绍</h2>
      <label class="form-field">
        <span>擅长 / 专业优势 <em>*</em></span>
        <textarea v-model.trim="form.specialty" rows="4" placeholder="面向机构展示的专业优势摘要"></textarea>
      </label>
      <label class="form-field">
        <span>简介 / 履历 <em>*</em></span>
        <textarea v-model.trim="form.intro" rows="7" placeholder="完整专家简介、学术任职与履历"></textarea>
      </label>
      <label class="form-field">
        <span>官网介绍链接</span>
        <input v-model.trim="form.profileUrl" type="url" placeholder="选填；未配置时客户端不展示官网入口" />
      </label>
    </section>
    <section class="form-section-card section-gutter">
      <div class="switch-row">
        <span>
          <strong>在客户端显示</strong>
          <small>隐藏后不参与专家库、时令主题与预约筛选</small>
        </span>
        <input v-model="form.published" type="checkbox" />
      </div>
    </section>
    <div class="booking-spacer"></div>
    <div class="booking-bottom-bar">
      <button type="button" class="btn btn--ghost" @click="goBack">取消</button>
      <button type="button" class="btn btn--primary" :disabled="saving" @click="save">
        {{ saving ? "保存中…" : "保存专家" }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { SERVICES } from "@/constants";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { assetUrl } from "@/utils/assets";
import { tierMeta } from "@/utils/coverage";
import { compressImage } from "@/utils/image";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import CoveragePicker from "@/components/CoveragePicker.vue";

const route = useRoute();
const router = useRouter();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const isNew = computed(() => !route.params.id);
const existing = computed(() =>
  route.params.id ? catalog.expertById(String(route.params.id)) : null
);
const saving = ref(false);
const defaultHospitalId = computed(() =>
  session.isSuperadmin ? catalog.adminScopeHospitalId : session.adminHospitalId
);
const form = reactive({
  id: existing.value?.id || "",
  name: existing.value?.name || "",
  tier: existing.value?.tier || "specialist",
  gender: existing.value?.gender || "neutral",
  hospitalId: existing.value?.hospitalId || defaultHospitalId.value,
  dept: existing.value?.dept || "",
  deptTitle: existing.value?.deptTitle || "",
  services: [...(existing.value?.services || ["讲座"])],
  coverageCities: [...(existing.value?.coverageCities || [])],
  specialty: existing.value?.specialty || "",
  intro: existing.value?.intro || "",
  leadDays: existing.value?.leadDays || 7,
  profileUrl: existing.value?.profileUrl || "",
  published: existing.value?.published !== false,
  photoData: existing.value?.photoData || "",
  photo: existing.value?.photo || "",
  photoCard: existing.value?.photoCard || "",
  photoDetail: existing.value?.photoDetail || ""
});
const avatarPreview = computed(() => {
  if (form.photoData) return form.photoData;
  if (form.photo) return assetUrl(form.photo);
  return assetUrl(
    form.gender === "female"
      ? "assets/avatars/doctor-female.svg"
      : form.gender === "male"
        ? "assets/avatars/doctor-male.svg"
        : "assets/avatars/doctor-neutral.svg"
  );
});
const defaultCoverageProvince = computed(
  () => catalog.hospitalById(form.hospitalId)?.province || ""
);

function onHospitalChange() {
  form.leadDays = tierMeta(form.tier).leadDays;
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

function resetPhoto() {
  form.photoData = "";
  form.photo = "";
  form.photoCard = "";
  form.photoDetail = "";
}

function validate() {
  if (!form.name) return "请填写专家姓名。";
  if (!form.hospitalId) return "请选择履约机构。";
  if (!form.dept) return "请填写科室方向。";
  if (!form.deptTitle) return "请填写科室/任职。";
  if (!form.services.length) return "请至少选择一种服务类型。";
  if (!form.coverageCities.length) return "请至少选择一个可履约属地。";
  if (!form.specialty) return "请填写擅长/专业优势。";
  if (!form.intro) return "请填写简介/履历。";
  return "";
}

async function save() {
  const message = validate();
  if (message) {
    ui.error(message);
    return;
  }
  saving.value = true;
  const hospital = catalog.hospitalById(form.hospitalId);
  const defaultAvatar =
    form.gender === "female"
      ? "assets/avatars/doctor-female.svg"
      : form.gender === "male"
        ? "assets/avatars/doctor-male.svg"
        : "assets/avatars/doctor-neutral.svg";
  const saved = await catalog.saveExpert({
    ...form,
    hospital: hospital?.name || "",
    region: hospital?.province || "",
    avatar: form.photoData || form.photo || defaultAvatar,
    photo: form.photoData || form.photo || defaultAvatar,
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
  router.replace(`/admin/experts/${saved.id}/edit`);
}

function goBack() {
  router.push("/admin/experts");
}
</script>
