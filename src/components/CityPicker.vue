<template>
  <BottomSheet
    :model-value="modelValue"
    title="选择所在城市"
    eyebrow="全国省市级联"
    subtitle="用于推荐附近医院与可履约专家"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <div class="city-picker">
      <div class="city-picker__controls">
        <label class="select-field">
          <span>省份</span>
          <select v-model="province" @change="onProvinceChange">
            <option value="" disabled>请选择省份</option>
            <option v-for="item in provinces" :key="item" :value="item">
              {{ item }}
            </option>
          </select>
          <AppIcon name="chevronDown" :size="15" />
        </label>
        <label class="select-field">
          <span>城市</span>
          <select v-model="city" :disabled="!province">
            <option value="" disabled>请选择城市</option>
            <option v-for="item in cities" :key="item" :value="item">
              {{ item }}
            </option>
          </select>
          <AppIcon name="chevronDown" :size="15" />
        </label>
      </div>
      <div class="quick-city">
        <span>常用城市</span>
        <div>
          <button
            v-for="item in quickCities"
            :key="item.city"
            type="button"
            class="chip"
            :class="{ 'is-active': city === item.city }"
            @click="chooseQuick(item)"
          >
            {{ item.label }}
          </button>
        </div>
      </div>
      <div class="city-picker__locate">
        <span>
          <AppIcon name="location" :size="18" />
          当前定位城市：{{ locatorLabel }}
        </span>
        <button type="button" class="text-link" @click="locate">重新定位</button>
      </div>
      <button
        type="button"
        class="btn btn--primary btn--block"
        :disabled="!province || !city"
        @click="apply"
      >
        查看该城市医院与专家
      </button>
    </div>
  </BottomSheet>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { getChinaCities } from "@/data/bootstrap";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import AppIcon from "./AppIcon.vue";
import BottomSheet from "./BottomSheet.vue";

const props = defineProps({ modelValue: Boolean });
const emit = defineEmits(["update:modelValue", "selected", "located"]);
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const cityData = getChinaCities();
const provinces = Object.keys(cityData);
const province = ref(catalog.currentProvince);
const city = ref(catalog.currentCity);
const locating = ref(false);

const quickCities = [
  { province: "北京市", city: "北京市", label: "北京" },
  { province: "天津市", city: "天津市", label: "天津" },
  { province: "上海市", city: "上海市", label: "上海" },
  { province: "广东省", city: "深圳市", label: "深圳" },
  { province: "山东省", city: "淄博市", label: "淄博" },
  { province: "山西省", city: "长治市", label: "长治" },
  { province: "湖南省", city: "株洲市", label: "株洲" }
];

const cities = computed(() => {
  if (!province.value) return [];
  return cityData[province.value] || [];
});
const locatorLabel = computed(
  () =>
    catalog.preferences.locationStatus === "located"
      ? `${catalog.preferences.province} ${catalog.preferences.city}`
      : "未开启定位，可手动选择"
);

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      province.value = catalog.currentProvince;
      city.value = catalog.currentCity;
    }
  }
);

function onProvinceChange() {
  city.value = cityData[province.value]?.[0] || "";
}

function chooseQuick(item) {
  province.value = item.province;
  city.value = item.city;
}

async function apply() {
  catalog.selectCity(province.value, city.value);
  if (session.isClientLoggedIn && session.currentUser?.profileCompleted) {
    await session.updateProfile({
      ...session.currentUser,
      province: province.value,
      city: city.value
    });
  }
  emit("selected", { province: province.value, city: city.value });
  emit("update:modelValue", false);
}

function locate() {
  if (!navigator.geolocation) {
    ui.error("当前浏览器不支持定位，请手动选择城市。");
    return;
  }
  locating.value = true;
  navigator.geolocation.getCurrentPosition(
    (position) => {
      locating.value = false;
      const coords = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy
      };
      catalog.setPreference({ coords, locationStatus: "located" });
      const nearest = catalog.activeHospitals[0];
      if (nearest) {
        province.value = nearest.province;
        city.value = nearest.city;
        catalog.selectHospital(nearest.id, "located");
        ui.success(`已定位并切换到 ${nearest.name}`);
        emit("located", nearest);
      }
    },
    () => {
      locating.value = false;
      catalog.setPreference({ locationStatus: "denied" });
      ui.error("定位未开启，请手动选择城市。");
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 }
  );
}
</script>
