<template>
  <div class="screen demand-new-screen">
    <PageHeader
      title="发起提需"
      eyebrow="没有合适公开资源？"
      subtitle="院方运营会电话联系并协调专家、日期与履约方案"
      fallback="/demands"
    />
    <section class="demand-intro section-gutter">
      <span><AppIcon name="briefcase" :size="22" /></span>
      <div>
        <strong>提需不是重新选号源</strong>
        <p>
          当公开专家、服务类型或日期无法满足时提交需求。医院完成匹配后，
          您直接基于匹配结果生成预约，不需要再次抢公开号源。
        </p>
      </div>
    </section>
    <section class="booking-section section-gutter demand-form-card">
      <div class="booking-section__head">
        <span>01</span>
        <div><h2>目标机构</h2><p>集团企康办需求只进入超级管理员需求池</p></div>
      </div>
      <div class="target-options">
        <button
          type="button"
          :class="{ 'is-active': form.targetType === 'group' }"
          @click="form.targetType = 'group'"
        >
          <span><AppIcon name="building" :size="19" /></span>
          <strong>集团企康办</strong>
          <small>由集团超级管理员统一协调</small>
          <i><AppIcon name="check" :size="15" /></i>
        </button>
        <button
          type="button"
          :class="{ 'is-active': form.targetType === 'hospital' }"
          @click="form.targetType = 'hospital'"
        >
          <span><AppIcon name="hospital" :size="19" /></span>
          <strong>指定履约医院</strong>
          <small>仅发送至所选医院运营</small>
          <i><AppIcon name="check" :size="15" /></i>
        </button>
      </div>
      <label v-if="form.targetType === 'hospital'" class="form-field">
        <span>目标医院 <em>*</em></span>
        <span class="form-select">
          <select v-model="form.targetHospitalId">
            <option value="" disabled>请选择医院</option>
            <option
              v-for="item in catalog.activeHospitals"
              :key="item.id"
              :value="item.id"
            >
              {{ item.name }}
            </option>
          </select>
          <AppIcon name="chevronDown" :size="15" />
        </span>
      </label>
    </section>
    <section class="booking-section section-gutter demand-form-card">
      <div class="booking-section__head">
        <span>02</span>
        <div><h2>服务与地点</h2><p>城市支持全国省市级联选择</p></div>
      </div>
      <div class="booking-service-grid is-demand">
        <button
          v-for="item in SERVICES"
          :key="item.id"
          type="button"
          class="booking-service-card"
          :class="{ 'is-active': form.serviceType === item.id }"
          @click="form.serviceType = item.id"
        >
          <span><AppIcon :name="item.id === '讲座' ? 'sparkles' : item.id === '健康咨询' ? 'shield' : 'file'" :size="20" /></span>
          <strong>{{ item.label }}</strong>
          <small>{{ item.desc }}</small>
        </button>
      </div>
      <div class="form-grid-2 city-form-row">
        <label class="form-field">
          <span>省份 <em>*</em></span>
          <span class="form-select">
            <select v-model="form.province" @change="onProvinceChange">
              <option value="" disabled>请选择省份</option>
              <option v-for="item in provinces" :key="item" :value="item">{{ item }}</option>
            </select>
            <AppIcon name="chevronDown" :size="15" />
          </span>
        </label>
        <label class="form-field">
          <span>城市 <em>*</em></span>
          <span class="form-select">
            <select v-model="form.city">
              <option value="" disabled>请选择城市</option>
              <option v-for="item in cities" :key="item" :value="item">{{ item }}</option>
            </select>
            <AppIcon name="chevronDown" :size="15" />
          </span>
        </label>
      </div>
    </section>
    <section class="booking-section section-gutter demand-form-card">
      <div class="booking-section__head">
        <span>03</span>
        <div><h2>项目需求</h2><p>日期可不填，由院方电话沟通后协调</p></div>
      </div>
      <label class="form-field">
        <span>需求主题 <em>*</em></span>
        <input v-model.trim="form.topic" placeholder="如：高净值客户体检报告解读" />
      </label>
      <div class="form-grid-2">
        <label class="form-field">
          <span>参与人群 <em>*</em></span>
          <input v-model.trim="form.participants" placeholder="如：企业员工" />
        </label>
        <label class="form-field">
          <span>预计人数 <em>*</em></span>
          <input v-model.number="form.estimatedPeople" type="number" inputmode="numeric" placeholder="如：50" />
        </label>
      </div>
      <div class="form-grid-2">
        <label class="form-field">
          <span>意向月份</span>
          <span class="form-select">
            <select v-model.number="form.preferredMonth">
              <option :value="0">暂不确定</option>
              <option v-for="item in 12" :key="item" :value="item">{{ item }}月</option>
            </select>
            <AppIcon name="chevronDown" :size="15" />
          </span>
        </label>
        <label class="form-field">
          <span>意向日期</span>
          <input v-model="form.preferredDate" type="date" />
        </label>
      </div>
      <label class="form-field">
        <span>详细说明</span>
        <textarea
          v-model.trim="form.note"
          rows="4"
          placeholder="请描述专家层级、科室方向、预算外的活动要求、场地条件等"
        ></textarea>
      </label>
    </section>
    <div class="booking-spacer"></div>
    <div class="booking-bottom-bar">
      <div>
        <small>需求直达</small>
        <strong>{{ form.targetType === "group" ? "集团企康办" : "指定医院运营" }}</strong>
      </div>
      <button type="button" class="btn btn--primary" :disabled="submitting" @click="submit">
        {{ submitting ? "提交中…" : "提交提需" }}
        <AppIcon v-if="!submitting" name="send" :size="16" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { SERVICES } from "@/constants";
import { getChinaCities } from "@/data/bootstrap";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useUiStore } from "@/stores/ui";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";

const router = useRouter();
const route = useRoute();
const booking = useBookingStore();
const catalog = useCatalogStore();
const ui = useUiStore();
const submitting = ref(false);
const cityData = getChinaCities();
const provinces = Object.keys(cityData);
const queryHospitalId = String(route.query.hospitalId || "");
const queryHospital = catalog.hospitalById(queryHospitalId);
const queryService = String(route.query.service || "");
const queryProvince = String(route.query.province || "");
const queryCity = String(route.query.city || "");
const initialProvince = normalizeProvince(
  queryProvince || queryHospital?.province || catalog.currentProvince
);
const initialCity = normalizeCity(
  initialProvince,
  queryCity || queryHospital?.city || catalog.currentCity
);
const form = reactive({
  targetType: "group",
  targetHospitalId:
    queryHospital?.id || catalog.currentHospital?.id || "",
  serviceType: SERVICES.some((item) => item.id === queryService)
    ? queryService
    : "讲座",
  province: initialProvince,
  city: initialCity,
  topic: String(route.query.topic || ""),
  participants: "",
  estimatedPeople: "",
  preferredMonth: 0,
  preferredDate: "",
  note: ""
});
const cities = computed(() => cityData[form.province] || []);

function normalizeProvince(value) {
  const text = String(value || "").trim();
  if (provinces.includes(text)) return text;
  const withSuffix = /市$/.test(text) ? text : `${text}市`;
  if (provinces.includes(withSuffix)) return withSuffix;
  return (
    provinces.find(
      (item) =>
        item.startsWith(text.replace(/[省市]$/, "")) ||
        text.replace(/[省市]$/, "").startsWith(item.replace(/[省市]$/, ""))
    ) ||
    provinces[0] ||
    ""
  );
}

function normalizeCity(province, value) {
  const options = cityData[province] || [];
  const text = String(value || "").trim();
  if (options.includes(text)) return text;
  return (
    options.find(
      (item) =>
        item.startsWith(text.replace(/市$/, "")) ||
        text.replace(/市$/, "").startsWith(item.replace(/市$/, ""))
    ) ||
    options[0] ||
    ""
  );
}

function onProvinceChange() {
  form.city = cities.value[0] || "";
}

async function submit() {
  submitting.value = true;
  const hospital = catalog.hospitalById(form.targetHospitalId);
  const result = await booking.createDemand({
    ...form,
    targetHospitalName:
      form.targetType === "group" ? "集团企康办" : hospital?.name || "",
    preferredMonth: form.preferredMonth || null
  });
  submitting.value = false;
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  ui.success("提需已提交，院方会尽快联系您");
  router.replace(`/demands/${result.demand.id}`);
}
</script>
