<template>
  <div class="admin-hospitals-page">
    <section class="platform-admin-panel">
      <div class="platform-admin-panel__head">
        <div>
          <span><AppIcon name="shield" :size="12" /> 平台权限</span>
          <h2>超级管理员</h2>
          <p>至少保留 1 个启用账号；当前 {{ activeSuperadmins }}/{{ superadmins.length }} 个可用</p>
        </div>
        <button
          v-if="session.isSuperadmin"
          class="btn btn--ghost btn--sm"
          type="button"
          @click="openAccountNew('superadmin')"
        >
          <AppIcon name="plus" :size="12" />
          新增超管
        </button>
      </div>
      <div class="platform-admin-list">
        <button
          v-for="account in superadmins"
          :key="account.username"
          class="platform-admin-row"
          :class="{ 'is-disabled': account.active === false }"
          type="button"
          :disabled="!session.canEditAdmin"
          @click="session.canEditAdmin && openAccount(account)"
        >
          <span class="platform-admin-row__avatar">{{ initialOf(account.name) }}</span>
          <span class="platform-admin-row__body">
            <strong>
              {{ account.name }}
              <i class="role-tag" :class="account.active === false ? 'is-off' : 'role-tag--superadmin'">
                {{ account.active === false ? "已停用" : "已启用" }}
              </i>
            </strong>
            <small>{{ account.username }} · {{ account.phone }}</small>
          </span>
          <AppIcon name="chevronRight" :size="13" />
        </button>
        <div v-if="!superadmins.length" class="platform-admin-empty">
          <AppIcon name="alert" :size="14" />
          尚未配置超级管理员，请立即新增。
        </div>
      </div>
    </section>

    <section class="platform-admin-panel">
      <div class="platform-admin-panel__head">
        <div>
          <span><AppIcon name="search" :size="12" /> 只读权限</span>
          <h2>集团数据查看员</h2>
          <p>可查看全部医院、项目与配置数据，不能新增、编辑、保存或停用</p>
        </div>
        <button
          v-if="session.isSuperadmin"
          class="btn btn--ghost btn--sm"
          type="button"
          @click="openAccountNew('viewer')"
        >
          <AppIcon name="plus" :size="12" />
          新增查看员
        </button>
      </div>
      <div v-if="viewerAccounts.length" class="platform-admin-list">
        <button
          v-for="account in viewerAccounts"
          :key="account.username"
          class="platform-admin-row"
          :class="{ 'is-disabled': account.active === false }"
          type="button"
          :disabled="!session.canEditAdmin"
          @click="session.canEditAdmin && openAccount(account)"
        >
          <span class="platform-admin-row__avatar is-viewer">{{ initialOf(account.name) }}</span>
          <span class="platform-admin-row__body">
            <strong>
              {{ account.name }}
              <i class="role-tag" :class="account.active === false ? 'is-off' : 'role-tag--viewer'">
                {{ account.active === false ? "已停用" : "只读" }}
              </i>
            </strong>
            <small>{{ account.username }} · {{ account.phone }}</small>
          </span>
          <AppIcon :name="session.canEditAdmin ? 'chevronRight' : 'eye'" :size="13" />
        </button>
      </div>
      <div v-else class="platform-admin-empty">
        <AppIcon name="search" :size="14" />
        暂未配置集团数据查看员。
      </div>
    </section>

    <div class="section-head section-head--admin hospital-account-section-head">
      <div>
        <h2>医院与运营账号</h2>
        <p>点击账号直接编辑，账号随医院统一维护</p>
      </div>
      <span>{{ hospitals.length }} 家</span>
    </div>

    <div class="hospital-admin-list">
      <article v-for="item in hospitals" :key="item.id" class="hospital-admin-card">
        <div class="hospital-admin-card__head">
          <div>
            <div class="hospital-admin-card__titleline">
              <strong>{{ item.name }}</strong>
              <button v-if="session.canEditAdmin" class="hospital-phone-chip" type="button" @click="edit(item)">
                <AppIcon name="phone" :size="9" />
                <span>{{ item.contactPhone || item.phone || "电话待配置" }}</span>
                <AppIcon name="edit" :size="9" />
              </button>
              <span v-else class="hospital-phone-chip is-static">
                <AppIcon name="phone" :size="9" />
                <span>{{ item.contactPhone || item.phone || "电话待配置" }}</span>
              </span>
            </div>
            <span>{{ regionText(item) }}</span>
          </div>
          <span :class="operatorsOf(item.id).length ? 'is-on' : 'is-off'">
            {{ operatorsOf(item.id).length ? "已配置运营" : "待配置运营" }}
          </span>
        </div>
        <div class="hospital-admin-card__stats">
          <span><b>{{ expertCount(item.id) }}</b> 位专家</span>
          <span><b>{{ pendingCount(item.id) }}</b> 待接单</span>
        </div>
        <div class="hospital-operator-list">
          <button
            v-for="account in operatorsOf(item.id)"
            :key="account.username"
            class="hospital-operator-row"
            :class="{ 'is-disabled': account.active === false }"
            type="button"
            :disabled="!session.canEditAdmin"
            @click="session.canEditAdmin && openAccount(account)"
          >
            <span class="hospital-operator-row__avatar">{{ initialOf(account.name) }}</span>
            <span class="hospital-operator-row__body">
              <strong>
                {{ account.name }}
                <i class="role-tag" :class="account.active === false ? 'is-off' : 'role-tag--operator'">
                  {{ account.active === false ? "已停用" : "运营" }}
                </i>
              </strong>
              <small>{{ account.username }} · {{ account.phone }}</small>
            </span>
            <AppIcon :name="session.canEditAdmin ? 'edit' : 'eye'" :size="12" />
          </button>
          <div v-if="!operatorsOf(item.id).length" class="hospital-operator-empty">
            <AppIcon name="users" :size="14" />
            <span>尚未分配运营人员，机构预约将无人接单</span>
          </div>
        </div>
        <div v-if="session.canEditAdmin" class="hospital-admin-card__actions">
          <button class="btn btn--ghost btn--sm" type="button" @click="edit(item)">
            <AppIcon name="edit" :size="12" />
            编辑医院资料
          </button>
          <button class="btn btn--ghost btn--sm" type="button" @click="openAccountNew('operator', item.id)">
            <AppIcon name="plus" :size="12" />
            添加运营账号
          </button>
        </div>
      </article>
    </div>

    <BottomSheet v-model="hospitalEditorOpen" :title="hospitalDraft.id ? '编辑医院' : '新增医院'" eyebrow="机构资料与定位">
      <label class="form-field">
        <span>医院全称 <em>*</em></span>
        <input v-model.trim="hospitalDraft.name" placeholder="请输入医院全称" />
      </label>
      <div class="form-grid-2">
        <label class="form-field">
          <span>省份 <em>*</em></span>
          <AppSelect
            v-model="hospitalDraft.province"
            :options="provinces"
            title="选择省份"
            @change="onProvinceChange"
          />
        </label>
        <label class="form-field">
          <span>城市 <em>*</em></span>
          <AppSelect
            v-model="hospitalDraft.city"
            :options="cities"
            title="选择城市"
          />
        </label>
      </div>
      <label class="form-field">
        <span>医院联系电话 <em>*</em></span>
        <input v-model.trim="hospitalDraft.contactPhone" type="tel" placeholder="如：010-69007777" />
      </label>
      <label class="form-field">
        <span>详细地址 <em>*</em></span>
        <textarea
          v-model.trim="hospitalDraft.address"
          rows="3"
          @blur="autoFillCoordinates"
        ></textarea>
      </label>
      <div class="geo-locate-row">
        <button
          class="btn btn--soft btn--sm"
          type="button"
          :disabled="geocoding"
          @click="fillCoordinatesFromAddress"
        >
          <AppIcon name="location" :size="13" />
          {{ geocoding ? "正在定位…" : "根据地址自动带出经纬度" }}
        </button>
        <a
          v-if="hospitalDraft.lat && hospitalDraft.lng"
          class="text-link"
          :href="mapPreviewUrl"
          target="_blank"
          rel="noopener"
        >
          高德查看
          <AppIcon name="arrowRight" :size="12" />
        </a>
      </div>
      <div class="form-grid-2">
        <label class="form-field">
          <span>纬度 <em>*</em></span>
          <input v-model.number="hospitalDraft.lat" type="number" step="0.000001" placeholder="如：40.100755" />
        </label>
        <label class="form-field">
          <span>经度 <em>*</em></span>
          <input v-model.number="hospitalDraft.lng" type="number" step="0.000001" placeholder="如：116.263899" />
        </label>
      </div>
      <p class="detail-note">
        离开地址输入框会尝试自动带出经纬度，也可点击按钮重新定位或直接手填微调。经纬度用于按定位计算医院距离和排序。
      </p>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="hospitalEditorOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="saveHospital">保存医院</button>
      </template>
    </BottomSheet>

    <BottomSheet v-model="accountEditorOpen" :title="accountDraft.isNew ? '新增院方账号' : '编辑院方账号'" eyebrow="角色与医院权限">
      <div class="field">
        <label>角色</label>
        <div class="choice-grid">
          <button
            v-for="role in accountRoles"
            :key="role.id"
            class="choice-tile"
            :class="{ 'is-active': accountDraft.role === role.id }"
            type="button"
            @click="accountDraft.role = role.id"
          >
            <strong>{{ role.label }}</strong>
          </button>
        </div>
        <span class="field-help">{{ currentRoleDesc }}</span>
      </div>
      <label v-if="accountDraft.role === 'operator'" class="form-field">
        <span>所属医院 <em>*</em></span>
        <AppSelect
          v-model="accountDraft.hospitalId"
          :options="hospitalOptions"
          title="选择所属医院"
        />
      </label>
      <div class="form-grid-2">
        <label class="form-field">
          <span>登录账号 <em>*</em></span>
          <input v-model.trim="accountDraft.username" :disabled="!accountDraft.isNew" />
        </label>
        <label class="form-field">
          <span>登录密码 <em v-if="accountDraft.isNew">*</em></span>
          <input v-model="accountDraft.password" type="text" :placeholder="accountDraft.isNew ? '至少 6 位' : '留空则不修改'" />
        </label>
      </div>
      <div class="form-grid-2">
        <label class="form-field">
          <span>姓名 <em>*</em></span>
          <input v-model.trim="accountDraft.name" />
        </label>
        <label class="form-field">
          <span>手机号 <em>*</em></span>
          <input v-model.trim="accountDraft.phone" type="tel" maxlength="11" />
        </label>
      </div>
      <label class="switch-row">
        <span><strong>启用账号</strong><small>停用后无法登录院方工作台</small></span>
        <input v-model="accountDraft.active" type="checkbox" />
      </label>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="accountEditorOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="saveAccount">保存账号</button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from "vue";
import { getChinaCities } from "@/data/bootstrap";
import { amapMarkerUrl, geocodeAddress } from "@/services/geocode";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { usePageScroll } from "@/composables/usePageScroll";
import AppIcon from "@/components/AppIcon.vue";
import BottomSheet from "@/components/BottomSheet.vue";
import AppSelect from "@/components/AppSelect.vue";

defineOptions({ name: "AdminHospitals" });
usePageScroll("AdminHospitals");

const catalog = useCatalogStore();
const booking = useBookingStore();
const session = useSessionStore();
const ui = useUiStore();
const data = getChinaCities();
const provinces = Object.keys(data);
const hospitalEditorOpen = ref(false);
const accountEditorOpen = ref(false);
const geocoding = ref(false);
const lastGeocodedAddress = ref("");
const hospitalDraft = reactive({
  id: "",
  name: "",
  province: "北京市",
  city: "北京市",
  address: "",
  contactPhone: "",
  lat: "",
  lng: ""
});
const accountDraft = reactive({
  isNew: true,
  username: "",
  password: "",
  name: "",
  phone: "",
  role: "operator",
  hospitalId: "",
  active: true
});
const accountRoles = [
  { id: "operator", label: "项目负责人", desc: "确认与跟进项目，维护本院号源、专家与方案。" },
  { id: "viewer", label: "集团数据查看员", desc: "查看全部医院与项目数据，不能新增、编辑、保存或停用。" },
  { id: "superadmin", label: "超级管理员", desc: "拥有全局权限，可配置医院、账号与全部号源。" }
];
const cities = computed(() => data[hospitalDraft.province] || []);
const hospitals = computed(() =>
  catalog.hospitals.filter((item) => item.active !== false)
);
const hospitalOptions = computed(() =>
  hospitals.value.map((hospital) => ({
    value: hospital.id,
    label: hospital.name
  }))
);
const mapPreviewUrl = computed(() =>
  amapMarkerUrl(hospitalDraft.lat, hospitalDraft.lng, hospitalDraft.name)
);
const superadmins = computed(() =>
  session.adminAccounts
    .filter((item) => item.role === "superadmin")
    .sort(
      (a, b) =>
        Number(b.active !== false) - Number(a.active !== false) ||
        a.name.localeCompare(b.name, "zh-CN")
    )
);
const activeSuperadmins = computed(
  () => superadmins.value.filter((item) => item.active !== false).length
);
const viewerAccounts = computed(() =>
  session.adminAccounts
    .filter((item) => item.role === "viewer")
    .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"))
);
const currentRoleDesc = computed(
  () =>
    accountRoles.find((item) => item.id === accountDraft.role)?.desc || ""
);

function operatorsOf(hospitalId) {
  return session.adminAccounts
    .filter(
      (item) =>
        item.role === "operator" && item.hospitalId === hospitalId
    )
    .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
}

function expertCount(id) {
  return catalog.publishedExperts.filter((item) => item.hospitalId === id).length;
}

function pendingCount(id) {
  return booking.appointments.filter(
    (item) => item.hospitalId === id && item.status === "pending"
  ).length;
}

function initialOf(name) {
  return String(name || "?").slice(0, 1);
}

function regionText(item) {
  if (!item.city || item.city === item.province) return item.province || "";
  return `${item.province || ""} ${item.city}`;
}

function edit(item) {
  Object.assign(hospitalDraft, {
    ...item,
    contactPhone: item.contactPhone || item.phone || ""
  });
  lastGeocodedAddress.value = String(item.address || "").trim();
  hospitalEditorOpen.value = true;
}

function openNewHospital() {
  Object.assign(hospitalDraft, {
    id: "",
    name: "",
    province: "北京市",
    city: "北京市",
    address: "",
    contactPhone: "",
    lat: "",
    lng: ""
  });
  lastGeocodedAddress.value = "";
  hospitalEditorOpen.value = true;
}

function openAccount(account) {
  Object.assign(accountDraft, {
    ...account,
    password: "",
    isNew: false
  });
  accountEditorOpen.value = true;
}

function openAccountNew(role, hospitalId = "") {
  Object.assign(accountDraft, {
    isNew: true,
    username: "",
    password: "",
    name: "",
    phone: "",
    role,
    hospitalId: hospitalId || hospitals.value[0]?.id || "",
    active: true
  });
  accountEditorOpen.value = true;
}

function onProvinceChange() {
  hospitalDraft.city = cities.value[0] || "";
}

async function fillCoordinatesFromAddress(options = {}) {
  const { silent = false } = options;
  if (geocoding.value) return;
  if (!hospitalDraft.address) {
    if (!silent) ui.error("请先填写详细地址。");
    return;
  }
  const address = String(hospitalDraft.address || "").trim();
  geocoding.value = true;
  const result = await geocodeAddress({
    address,
    city: hospitalDraft.city,
    province: hospitalDraft.province
  });
  geocoding.value = false;
  if (!result.ok) {
    if (!silent) ui.error(result.message);
    return;
  }
  hospitalDraft.lat = result.lat;
  hospitalDraft.lng = result.lng;
  lastGeocodedAddress.value = address;
  if (silent) return;
  if (result.message) ui.toast(result.message, "info", 3200);
  else ui.success("已根据地址带出经纬度，可再手动微调");
}

function autoFillCoordinates() {
  const address = String(hospitalDraft.address || "").trim();
  if (!address || address === lastGeocodedAddress.value) return;
  fillCoordinatesFromAddress({ silent: true });
}

async function saveHospital() {
  if (!hospitalDraft.name || !hospitalDraft.contactPhone || !hospitalDraft.address) {
    ui.error("请填写医院名称、联系电话和地址。");
    return;
  }
  if (!hospitalDraft.lat || !hospitalDraft.lng) {
    ui.error("请填写医院经纬度。");
    return;
  }
  const saved = await catalog.saveHospital(hospitalDraft);
  if (!saved) {
    ui.error("医院资料保存失败，请稍后重试。");
    return;
  }
  booking.logOperation(
    hospitalDraft.id ? "编辑医院资料" : "新增医院",
    `${saved.name} · ${saved.contactPhone} · ${saved.lat},${saved.lng}`,
    { entityType: "hospital", entityId: saved.id }
  );
  hospitalEditorOpen.value = false;
  ui.success(hospitalDraft.id ? "医院资料已保存" : "医院已新增");
}

async function saveAccount() {
  const result = await session.saveAdminAccount({
    ...accountDraft,
    hospitalId:
      accountDraft.role === "operator" ? accountDraft.hospitalId : ""
  });
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  booking.logOperation(
    accountDraft.isNew ? "新增院方账号" : "编辑院方账号",
    `${result.account.name} · ${result.account.username}`,
    { entityType: "admin_account", entityId: result.account.username }
  );
  accountEditorOpen.value = false;
  ui.success("院方账号已保存");
}

onMounted(() => {
  window.addEventListener("admin:hospital-add", openNewHospital);
});
onUnmounted(() => {
  window.removeEventListener("admin:hospital-add", openNewHospital);
});
</script>
