<template>
  <div class="admin-institutions-page">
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
        @click="edit(item)"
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
        <AppIcon name="chevronRight" :size="14" />
      </button>
    </div>

    <div v-if="!accounts.length" class="empty-state">
      <span class="empty-state__icon"><AppIcon name="users" :size="26" /></span>
      <h3>尚未开通机构账号</h3>
      <p>点击右上角开通后，该手机号才能登录机构端。</p>
    </div>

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
      <div class="field">
        <label>单位名称 <span>选填，机构登录后补充</span></label>
        <input v-model.trim="draft.orgName" placeholder="如已知可填写，否则留空" />
      </div>
      <div class="field-row">
        <div class="field">
          <label>机构类型 <span>选填</span></label>
          <select v-model="draft.orgType">
            <option value="">待机构登录后选择</option>
            <option v-for="item in INSTITUTION_TYPES" :key="item" :value="item">{{ item }}</option>
          </select>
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
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from "vue";
import { INSTITUTION_TYPES } from "@/constants";
import { useBookingStore } from "@/stores/booking";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import AppIcon from "@/components/AppIcon.vue";
import BottomSheet from "@/components/BottomSheet.vue";

const session = useSessionStore();
const booking = useBookingStore();
const ui = useUiStore();
const editorOpen = ref(false);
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
