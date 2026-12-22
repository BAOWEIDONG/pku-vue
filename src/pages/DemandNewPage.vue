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
        <div><h2>目标医院</h2><p>请选择需要承接本次提需的履约医院</p></div>
      </div>
      <label class="form-field">
        <span>目标医院 <em>*</em></span>
        <AppSelect
          v-model="form.targetHospitalId"
          :options="hospitalOptions"
          placeholder="请选择目标医院"
          title="选择目标医院"
          searchable
          search-placeholder="搜索医院名称"
        />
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
          <AppSelect
            v-model="form.province"
            :options="provinces"
            placeholder="请选择省份"
            title="选择省份"
            @change="onProvinceChange"
          />
        </label>
        <label class="form-field">
          <span>城市 <em>*</em></span>
          <AppSelect
            v-model="form.city"
            :options="cities"
            placeholder="请选择城市"
            title="选择城市"
          />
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
          <AppSelect
            v-model="form.preferredMonth"
            :options="preferredMonthOptions"
            title="选择意向月份"
          />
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
        <strong>{{ selectedHospital?.name || "请选择目标医院" }}</strong>
      </div>
      <button
        type="button"
        class="btn btn--primary"
        :disabled="submitting || !selectedHospital"
        @click="submit"
      >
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
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { cityName, provinceName } from "@/utils/coverage";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import AppSelect from "@/components/AppSelect.vue";

const router = useRouter();
const route = useRoute();
const booking = useBookingStore();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const submitting = ref(false);
const cityData = getChinaCities();
const provinces = Object.keys(cityData);
const queryHospitalId = String(route.query.hospitalId || "");
const queryHospital = catalog.hospitalById(queryHospitalId);
const queryService = String(route.query.service || "");
const queryProvince = String(route.query.province || "");
const queryCity = String(route.query.city || "");
const preferredProvince = catalog.preferences.regionChosen
  ? catalog.currentProvince
  : "";
const preferredCity = catalog.preferences.regionChosen
  ? catalog.currentCity
  : "";
const initialProvince = provinceName(
  queryProvince ||
    preferredProvince ||
    queryHospital?.province ||
    session.currentUser?.province ||
    catalog.currentHospital?.province ||
    catalog.currentProvince
);
const resolvedCity = cityName(
  queryCity ||
    preferredCity ||
    queryHospital?.city ||
    session.currentUser?.city ||
    catalog.currentHospital?.city ||
    catalog.currentCity,
  initialProvince
);
const initialCity = cityData[initialProvince]?.includes(resolvedCity)
  ? resolvedCity
  : cityData[initialProvince]?.[0] || "";
const form = reactive({
  targetType: "hospital",
  targetHospitalId: "",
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
const hospitalOptions = computed(() =>
  catalog.activeHospitals.map((hospital) => ({
    value: hospital.id,
    label: hospital.name
  }))
);
const selectedHospital = computed(
  () => catalog.hospitalById(form.targetHospitalId) || null
);
const preferredMonthOptions = [
  { value: 0, label: "暂不确定" },
  ...Array.from({ length: 12 }, (_, index) => ({
    value: index + 1,
    label: `${index + 1}月`
  }))
];

function onProvinceChange() {
  form.city = cities.value[0] || "";
}

async function submit() {
  if (!selectedHospital.value) {
    ui.error("请先选择目标医院。");
    return;
  }
  submitting.value = true;
  const result = await booking.createDemand({
    ...form,
    targetType: "hospital",
    targetHospitalName: selectedHospital.value.name,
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
