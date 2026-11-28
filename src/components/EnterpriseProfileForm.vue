<template>
  <form class="profile-form" @submit.prevent="$emit('submit', draft)">
    <div class="profile-form__grid">
      <label class="form-field">
        <span>联系人姓名 <em>*</em></span>
        <input v-model.trim="draft.name" autocomplete="name" placeholder="请输入联系人姓名" />
      </label>
      <OrgPicker
        v-model="draft.orgName"
        label="机构名称"
        required
        placeholder="搜索并选择所属机构"
        hint="从机构字典中选择，支持名称模糊搜索；未找到请联系平台管理员。"
        @change="onOrgChange"
      />
      <label class="form-field">
        <span>机构类型 <em>*</em></span>
        <span class="form-select">
          <select v-model="draft.orgType">
            <option v-for="item in INSTITUTION_TYPES" :key="item" :value="item">
              {{ item }}
            </option>
          </select>
          <AppIcon name="chevronDown" :size="15" />
        </span>
      </label>
      <label class="form-field">
        <span>职务</span>
        <input v-model.trim="draft.title" autocomplete="organization-title" placeholder="如：员工健康负责人" />
      </label>
      <label class="form-field">
        <span>联系人手机号 <em>*</em></span>
        <input
          v-model.trim="draft.contactPhone"
          type="tel"
          inputmode="numeric"
          maxlength="11"
          autocomplete="tel"
          placeholder="用于接收院方联系"
        />
        <small>默认使用登录手机号，可按项目联系人修改</small>
      </label>
      <label class="form-field">
        <span>通知邮箱 <em>*</em></span>
        <input
          v-model.trim="draft.email"
          type="email"
          autocomplete="email"
          placeholder="用于接收方案与推送通知"
        />
      </label>
    </div>
    <div class="profile-location">
      <span class="profile-location__icon"><AppIcon name="location" :size="18" /></span>
      <div>
        <strong>所在省市：{{ draft.province }} {{ draft.city }}</strong>
        <p>根据定位或首页城市自动同步，无需手动填写。</p>
      </div>
      <RouterLink to="/" class="text-link">去修改</RouterLink>
    </div>
    <label class="check-row check-row--block">
      <input v-model="agree" type="checkbox" />
      <span>我确认以上资料真实有效，并同意院方项目组通过预留电话或邮箱联系我。</span>
    </label>
    <button
      type="submit"
      class="btn btn--primary btn--block profile-submit"
      :disabled="!agree || submitting"
    >
      {{ submitting ? "保存中…" : submitLabel }}
      <AppIcon v-if="!submitting" name="check" :size="17" />
    </button>
  </form>
</template>

<script setup>
import { reactive, ref, watch } from "vue";
import { INSTITUTION_TYPES } from "@/constants";
import { useCatalogStore } from "@/stores/catalog";
import { cityName, provinceName } from "@/utils/coverage";
import AppIcon from "./AppIcon.vue";
import OrgPicker from "./OrgPicker.vue";
import { useOrganizationStore } from "@/stores/organizations";

const props = defineProps({
  initial: { type: Object, default: () => ({}) },
  submitLabel: { type: String, default: "保存企业资料" },
  submitting: Boolean
});
defineEmits(["submit"]);
const catalog = useCatalogStore();
const organizations = useOrganizationStore();
const agree = ref(false);

function resolveDraftRegion() {
  if (catalog.preferences.regionChosen || !props.initial?.province) {
    return {
      province: catalog.currentProvince,
      city: catalog.currentCity
    };
  }
  const province = provinceName(props.initial.province);
  return {
    province,
    city: cityName(props.initial.city, province) || catalog.currentCity
  };
}

const draft = reactive({
  name: "",
  orgName: "",
  orgType: "保险公司",
  title: "",
  contactPhone: "",
  email: "",
  province: catalog.currentProvince,
  city: catalog.currentCity,
  ...props.initial,
  ...resolveDraftRegion()
});

watch(
  () => [
    catalog.currentProvince,
    catalog.currentCity,
    catalog.preferences.regionChosen,
    props.initial
  ],
  () => {
    const region = resolveDraftRegion();
    draft.province = region.province;
    draft.city = region.city;
    Object.entries(props.initial || {}).forEach(([key, value]) => {
      if (value != null && key !== "province" && key !== "city") {
        draft[key] = value;
      }
    });
  },
  { deep: true }
);

function onOrgChange(name) {
  const organization = organizations.byName(name);
  if (!organization) return;
  if (organization.type) draft.orgType = organization.type;
}
</script>
