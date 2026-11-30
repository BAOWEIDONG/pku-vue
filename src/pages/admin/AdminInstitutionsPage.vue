<template>
  <div class="admin-institutions-page">
    <div class="institution-mode-switch">
      <button
        type="button"
        :class="{ 'is-active': mode === 'accounts' }"
        @click="mode = 'accounts'"
      >
        <AppIcon name="users" :size="13" />
        登录白名单
      </button>
      <button
        type="button"
        :class="{ 'is-active': mode === 'dictionary' }"
        @click="mode = 'dictionary'"
      >
        <AppIcon name="building" :size="13" />
        机构字典
        <i>{{ organizations.organizations.length }}</i>
      </button>
    </div>

    <template v-if="mode === 'accounts'">
    <div class="admin-stats admin-stats--three">
      <div class="admin-stat">
        <small>已开通</small>
        <strong>{{ activeCount }}</strong>
        <span>可登录机构账号</span>
      </div>
      <div class="admin-stat">
        <small>已停用</small>
        <strong>{{ accounts.length - activeCount }}</strong>
        <span>不可登录</span>
      </div>
      <div class="admin-stat">
        <small>覆盖机构</small>
        <strong>{{ orgCount }}</strong>
        <span>集团与分支机构</span>
      </div>
    </div>

    <div class="institution-account-note">
      <AppIcon name="shield" :size="15" />
      <span>
        机构手机号是登录白名单。开通时只需填写手机号与姓名，单位、机构类型、职务、联系方式和通知邮箱由机构首次登录后补充完整；未开通手机号将无法获取验证码登录。
      </span>
    </div>

    <div class="account-list institution-account-list">
      <button
        v-for="item in accounts"
        :key="item.phone"
        class="account-row"
        :class="{ 'is-disabled': item.active === false }"
        type="button"
        :disabled="!session.canEditAdmin"
        @click="session.canEditAdmin && edit(item)"
      >
        <span class="account-row__avatar">{{ initialOf(item.orgName || item.name) }}</span>
        <span class="account-row__body">
          <strong>
            {{ item.orgName || "未填写单位" }}
            <i class="role-tag role-tag--operator">{{ item.orgType || "资料待补充" }}</i>
            <i v-if="item.active === false" class="role-tag is-off">已停用</i>
          </strong>
          <span>
            {{ item.name || "未填写姓名" }} ·
            <a :href="`tel:${item.phone}`" class="tel-link" @click.stop>{{ item.phone }}</a>
          </span>
          <small>{{ regionText(item) }}{{ item.email ? ` · ${item.email}` : "" }}</small>
        </span>
        <AppIcon :name="session.canEditAdmin ? 'chevronRight' : 'eye'" :size="14" />
      </button>
    </div>

    <div v-if="!accounts.length" class="empty-state">
      <span class="empty-state__icon"><AppIcon name="users" :size="26" /></span>
      <h3>尚未开通机构账号</h3>
      <p>点击右上角开通后，该手机号才能登录机构端。</p>
    </div>
    </template>

    <template v-else>
      <div class="org-dictionary-toolbar">
        <div class="org-dictionary-search">
          <AppIcon name="search" :size="15" />
          <input
            v-model.trim="orgSearch"
            type="search"
            placeholder="搜索机构名称、类型或地区"
            autocomplete="off"
          />
          <button v-if="orgSearch" type="button" aria-label="清空" @click="orgSearch = ''">
            <AppIcon name="x" :size="11" />
          </button>
        </div>
        <button v-if="session.canEditAdmin" class="btn btn--primary btn--sm" type="button" @click="openOrgNew">
          <AppIcon name="plus" :size="13" />
          新增机构
        </button>
      </div>
      <p class="org-dictionary-hint">
        <AppIcon name="shield" :size="13" />
        机构字典用于机构白名单开通与企业资料维护，机构名称不再手工填写，统一从字典中模糊搜索选择。
      </p>
      <div class="org-dictionary-list">
        <button
          v-for="item in filteredOrganizations"
          :key="item.id"
          class="org-dictionary-row"
          :class="{ 'is-off': item.active === false }"
          type="button"
          :disabled="!session.canEditAdmin"
          @click="session.canEditAdmin && openOrgEdit(item)"
        >
          <span class="org-dictionary-row__mark">{{ (item.name || "机").slice(0, 1) }}</span>
          <span class="org-dictionary-row__body">
            <strong>
              {{ item.name }}
              <i class="role-tag" :class="item.active === false ? 'is-off' : 'role-tag--operator'">
                {{ item.active === false ? "已停用" : item.type || "企业" }}
              </i>
            </strong>
            <small>{{ item.region || "地区待补充" }}{{ item.active === false ? " · 不在下拉中展示" : "" }}</small>
          </span>
          <AppIcon :name="session.canEditAdmin ? 'edit' : 'eye'" :size="13" />
        </button>
        <div v-if="!filteredOrganizations.length" class="empty-state">
          <span class="empty-state__icon"><AppIcon name="search" :size="24" /></span>
          <h3>未找到匹配机构</h3>
          <p>可调整关键词，或点击右上角新增机构。</p>
        </div>
      </div>
    </template>

    <BottomSheet
      v-model="editorOpen"
      :title="draft.originalPhone ? '编辑机构账号' : '开通机构账号'"
      eyebrow="仅手机号与姓名为必填，其余资料由机构登录后补充"
    >
      <div class="institution-account-banner">
        <AppIcon name="phone" :size="15" />
        <span>
          <strong>手机号与姓名即可开通白名单</strong>
          <small>其余资料选填，机构人员首次登录后必须补充完整才能预约；停用后该手机号无法登录。</small>
        </span>
      </div>
      <div class="field-row">
        <div class="field">
          <label>登录手机号 <em>*</em></label>
          <input v-model.trim="draft.phone" type="tel" inputmode="numeric" maxlength="11" placeholder="11 位手机号" />
        </div>
        <div class="field">
          <label>姓名 <em>*</em></label>
          <input v-model.trim="draft.name" placeholder="机构联系人姓名" />
        </div>
      </div>
      <OrgPicker
        v-model="draft.orgName"
        label="单位名称（选填，机构登录后补充）"
        placeholder="搜索并选择机构，留空则由机构登录后补充"
        hint="从机构字典选择，支持模糊搜索。"
        @change="onOrgNameChange"
      />
      <div class="field-row">
        <div class="field">
          <label>机构类型 <span>选填</span></label>
          <AppSelect
            v-model="draft.orgType"
            :options="accountOrgTypeOptions"
            title="选择机构类型"
          />
        </div>
        <div class="field">
          <label>职务 <span>选填</span></label>
          <input v-model.trim="draft.title" placeholder="机构登录后补充" />
        </div>
      </div>
      <div class="field-row">
        <div class="field">
          <label>联系方式 <span>选填</span></label>
          <input v-model.trim="draft.contactPhone" type="tel" maxlength="11" placeholder="默认同登录手机号" />
        </div>
        <div class="field">
          <label>通知邮箱 <span>选填，登录后必填</span></label>
          <input v-model.trim="draft.email" type="email" placeholder="name@company.com" />
        </div>
      </div>
      <label class="switch-row">
        <span><strong>允许登录机构端</strong><small>停用后手机号无法获取验证码登录</small></span>
        <input v-model="draft.active" type="checkbox" />
      </label>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="editorOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="save">
          保存机构账号
          <AppIcon name="check" :size="14" />
        </button>
      </template>
    </BottomSheet>

    <BottomSheet
      v-model="orgEditorOpen"
      :title="orgDraft.id ? '编辑机构' : '新增机构'"
      eyebrow="机构字典 · 全平台共用"
    >
      <label class="form-field">
        <span>机构全称 <em>*</em></span>
        <input v-model.trim="orgDraft.name" placeholder="请输入机构工商全称" />
      </label>
      <div class="form-grid-2">
        <label class="form-field">
          <span>机构类型 <em>*</em></span>
          <AppSelect
            v-model="orgDraft.type"
            :options="INSTITUTION_TYPES"
            title="选择机构类型"
          />
        </label>
        <label class="form-field">
          <span>所在省份</span>
          <AppSelect
            v-model="orgDraft.region"
            :options="provinces"
            title="选择所在省份"
          />
        </label>
      </div>
      <label class="switch-row">
        <span><strong>在机构下拉中展示</strong><small>停用后仍保留历史资料，但新选择时不可选</small></span>
        <input v-model="orgDraft.active" type="checkbox" />
      </label>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="orgEditorOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="saveOrganization">保存机构</button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from "vue";
import { INSTITUTION_TYPES } from "@/constants";
import { getChinaCities } from "@/data/bootstrap";
import { useBookingStore } from "@/stores/booking";
import { useOrganizationStore } from "@/stores/organizations";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { usePageScroll } from "@/composables/usePageScroll";
import AppIcon from "@/components/AppIcon.vue";
import BottomSheet from "@/components/BottomSheet.vue";
import OrgPicker from "@/components/OrgPicker.vue";
import AppSelect from "@/components/AppSelect.vue";

defineOptions({ name: "AdminInstitutions" });
usePageScroll("AdminInstitutions");

const session = useSessionStore();
const booking = useBookingStore();
const organizations = useOrganizationStore();
const ui = useUiStore();
const data = getChinaCities();
const provinces = Object.keys(data);
const accountOrgTypeOptions = [
  { value: "", label: "待机构登录后选择" },
  ...INSTITUTION_TYPES.map((item) => ({ value: item, label: item }))
];
const mode = ref("accounts");
const orgSearch = ref("");
const editorOpen = ref(false);
const orgEditorOpen = ref(false);
const draft = reactive({
  originalPhone: "",
  phone: "",
  name: "",
  orgName: "",
  orgType: "",
  title: "",
  contactPhone: "",
  email: "",
  province: "北京市",
  city: "北京市",
  active: true
});
const accounts = computed(() =>
  session.institutionAccounts
    .slice()
    .sort(
      (a, b) =>
        Number(b.active !== false) - Number(a.active !== false) ||
        String(a.orgName || "").localeCompare(String(b.orgName || ""), "zh-CN")
    )
);
const filteredOrganizations = computed(() => {
  const q = orgSearch.value.trim().toLowerCase();
  const list = organizations.organizations
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  if (!q) return list;
  return list.filter((item) =>
    `${item.name} ${item.type || ""} ${item.region || ""}`.toLowerCase().includes(q)
  );
});
const orgDraft = reactive({
  id: "",
  name: "",
  type: "企业",
  region: "北京市",
  active: true
});
const activeCount = computed(
  () => accounts.value.filter((item) => item.active !== false).length
);
const orgCount = computed(
  () =>
    new Set(
      accounts.value
        .filter((item) => item.active !== false && item.orgName)
        .map((item) => item.orgName)
    ).size
);

function initialOf(name) {
  return String(name || "?").slice(0, 1);
}

function regionText(item) {
  if (!item.city || item.city === item.province) {
    return item.province || "地区待补充";
  }
  return `${item.province || ""} ${item.city}`;
}

function openNew() {
  Object.assign(draft, {
    originalPhone: "",
    phone: "",
    name: "",
    orgName: "",
    orgType: "",
    title: "",
    contactPhone: "",
    email: "",
    province: "北京市",
    city: "北京市",
    active: true
  });
  editorOpen.value = true;
}

function edit(item) {
  Object.assign(draft, {
    ...item,
    originalPhone: item.phone
  });
  editorOpen.value = true;
}

function onOrgNameChange(name) {
  const organization = organizations.byName(name);
  if (!organization) return;
  if (organization.type) draft.orgType = organization.type;
  if (organization.region) {
    draft.province = organization.region;
    draft.city = organization.region;
  }
}

function openOrgNew() {
  Object.assign(orgDraft, {
    id: "",
    name: "",
    type: "企业",
    region: "北京市",
    active: true
  });
  orgEditorOpen.value = true;
}

function openOrgEdit(item) {
  Object.assign(orgDraft, {
    ...item,
    region: item.region || "北京市"
  });
  orgEditorOpen.value = true;
}

function saveOrganization() {
  const result = organizations.save(orgDraft);
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  booking.logOperation(
    orgDraft.id ? "编辑机构字典" : "新增机构字典",
    result.organization.name,
    { entityType: "organization", entityId: result.organization.id }
  );
  orgEditorOpen.value = false;
  ui.success(orgDraft.id ? "机构字典已更新" : "机构已加入字典");
}

async function save() {
  const result = await session.saveInstitutionAccount({
    ...draft,
    contactPhone: draft.contactPhone || draft.phone,
    province: draft.province || "北京市",
    city: draft.city || "北京市"
  });
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  booking.logOperation(
    draft.originalPhone ? "编辑机构账号" : "新增机构账号",
    `${result.account.name} · ${result.account.phone}`,
    { entityType: "institution_account", entityId: result.account.phone }
  );
  editorOpen.value = false;
  ui.success("机构白名单已保存");
}

onMounted(() => window.addEventListener("admin:institution-add", openNew));
onUnmounted(() => window.removeEventListener("admin:institution-add", openNew));
</script>
