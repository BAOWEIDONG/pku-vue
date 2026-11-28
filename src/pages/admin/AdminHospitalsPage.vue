<template>
  <div class="screen admin-hospitals-page">
    <PageHeader
      title="医院机构"
      eyebrow="超级管理员 · 全量医院"
      subtitle="维护医院名称、联系电话、地址与经纬度"
      :back="false"
    >
      <template #actions>
        <button type="button" class="icon-button" @click="openNew"><AppIcon name="plus" :size="20" /></button>
      </template>
    </PageHeader>
    <div class="hospital-admin-list section-gutter">
      <article v-for="item in catalog.activeHospitals" :key="item.id" class="hospital-admin-card">
        <div class="hospital-admin-card__head">
          <div>
            <strong>{{ item.name }}</strong>
            <a :href="`tel:${item.contactPhone}`" class="hospital-phone-pill">
              <AppIcon name="phone" :size="13" />
              {{ item.contactPhone }}
            </a>
          </div>
          <button type="button" class="icon-button" @click="edit(item)">
            <AppIcon name="edit" :size="16" />
          </button>
        </div>
        <p><AppIcon name="location" :size="14" />{{ item.province }} {{ item.city }} · {{ item.address }}</p>
        <div class="hospital-admin-card__meta">
          <span>经纬度 {{ item.lat }}, {{ item.lng }}</span>
          <span>{{ expertCount(item.id) }} 位专家</span>
          <em v-if="item.flagship">旗舰院区</em>
        </div>
      </article>
    </div>
    <BottomSheet v-model="editorOpen" :title="draft.id ? '编辑医院' : '新增医院'" eyebrow="机构资料与定位">
      <label class="form-field">
        <span>医院全称 <em>*</em></span>
        <input v-model.trim="draft.name" placeholder="请输入医院全称" />
      </label>
      <div class="form-grid-2">
        <label class="form-field">
          <span>省份 <em>*</em></span>
          <span class="form-select">
            <select v-model="draft.province" @change="onProvinceChange">
              <option v-for="item in provinces" :key="item" :value="item">{{ item }}</option>
            </select>
            <AppIcon name="chevronDown" :size="14" />
          </span>
        </label>
        <label class="form-field">
          <span>城市 <em>*</em></span>
          <span class="form-select">
            <select v-model="draft.city">
              <option v-for="item in cities" :key="item" :value="item">{{ item }}</option>
            </select>
            <AppIcon name="chevronDown" :size="14" />
          </span>
        </label>
      </div>
      <label class="form-field">
        <span>医院联系电话 <em>*</em></span>
        <input v-model.trim="draft.contactPhone" type="tel" placeholder="如：010-69007777" />
      </label>
      <label class="form-field">
        <span>详细地址 <em>*</em></span>
        <textarea v-model.trim="draft.address" rows="3"></textarea>
      </label>
      <div class="form-grid-2">
        <label class="form-field">
          <span>纬度 <em>*</em></span>
          <input v-model.number="draft.lat" type="number" step="0.000001" placeholder="如：40.100755" />
        </label>
        <label class="form-field">
          <span>经度 <em>*</em></span>
          <input v-model.number="draft.lng" type="number" step="0.000001" placeholder="如：116.263899" />
        </label>
      </div>
      <p class="detail-note">按要求不使用地图选点，直接填写经纬度即可。经纬度用于按定位计算医院距离和排序。</p>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="editorOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="save">保存医院</button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { getChinaCities } from "@/data/bootstrap";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useUiStore } from "@/stores/ui";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import BottomSheet from "@/components/BottomSheet.vue";

const catalog = useCatalogStore();
const booking = useBookingStore();
const ui = useUiStore();
const editorOpen = ref(false);
const data = getChinaCities();
const provinces = Object.keys(data);
const draft = reactive({
  id: "",
  name: "",
  province: "北京市",
  city: "北京市",
  address: "",
  contactPhone: "",
  lat: "",
  lng: ""
});
const cities = computed(() => data[draft.province] || []);

function expertCount(id) {
  return catalog.publishedExperts.filter((item) => item.hospitalId === id).length;
}

function openNew() {
  Object.assign(draft, {
    id: "",
    name: "",
    province: "北京市",
    city: "北京市",
    address: "",
    contactPhone: "",
    lat: "",
    lng: ""
  });
  editorOpen.value = true;
}

function edit(item) {
  Object.assign(draft, {
    ...item,
    contactPhone: item.contactPhone || item.phone
  });
  editorOpen.value = true;
}

function onProvinceChange() {
  draft.city = cities.value[0] || "";
}

async function save() {
  if (!draft.name || !draft.contactPhone || !draft.address) {
    ui.error("请填写医院名称、联系电话和地址。");
    return;
  }
  if (!draft.lat || !draft.lng) {
    ui.error("请填写医院经纬度。");
    return;
  }
  const saved = await catalog.saveHospital(draft);
  if (!saved) {
    ui.error("医院资料保存失败，请稍后重试。");
    return;
  }
  booking.logOperation(
    draft.id ? "编辑医院资料" : "新增医院",
    `${saved.name} · ${saved.contactPhone} · ${saved.lat},${saved.lng}`,
    { entityType: "hospital", entityId: saved.id }
  );
  editorOpen.value = false;
  ui.success(draft.id ? "医院资料已保存" : "医院已新增");
}
</script>
