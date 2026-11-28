<template>
  <div class="screen admin-institutions-page">
    <PageHeader
      title="机构登录白名单"
      eyebrow="手机号准入 · 资料后补"
      subtitle="手机号与姓名必填，其余资料由机构登录后自行完善"
      :back="false"
    >
      <template #actions>
        <button type="button" class="icon-button" @click="openNew"><AppIcon name="plus" :size="20" /></button>
      </template>
    </PageHeader>
    <label class="search-box institution-search section-gutter">
      <AppIcon name="search" :size="16" />
      <input v-model.trim="search" placeholder="搜索手机号 / 姓名 / 机构" />
    </label>
    <div class="institution-list section-gutter">
      <article v-for="item in accounts" :key="item.phone" class="institution-card">
        <span class="institution-card__avatar">{{ item.name?.slice(-2) }}</span>
        <div class="institution-card__copy">
          <strong>{{ item.name }}</strong>
          <p>{{ formatPhone(item.phone) }}</p>
          <small>{{ item.orgName || "待机构登录后补充资料" }}</small>
          <em v-if="item.email">{{ item.email }}</em>
        </div>
        <div class="institution-card__side">
          <span class="visibility-pill" :class="{ 'is-on': item.active !== false }">
            <i></i>{{ item.active !== false ? "可登录" : "已停用" }}
          </span>
          <button type="button" @click="edit(item)"><AppIcon name="edit" :size="16" /></button>
        </div>
      </article>
    </div>
    <EmptyState
      v-if="!accounts.length"
      title="暂无机构账号"
      description="新增手机号与姓名后，该手机号才可登录机构端。"
      icon="building"
    />
    <BottomSheet v-model="editorOpen" :title="draft.originalPhone ? '编辑机构白名单' : '新增机构白名单'" eyebrow="手机号是唯一登录凭证">
      <div class="form-grid-2">
        <label class="form-field">
          <span>登录手机号 <em>*</em></span>
          <input v-model.trim="draft.phone" type="tel" maxlength="11" placeholder="11 位手机号" />
        </label>
        <label class="form-field">
          <span>联系人姓名 <em>*</em></span>
          <input v-model.trim="draft.name" placeholder="请输入姓名" />
        </label>
      </div>
      <label class="form-field">
        <span>机构名称</span>
        <input v-model.trim="draft.orgName" placeholder="可留空，由机构登录后完善" />
      </label>
      <label class="form-field">
        <span>机构类型</span>
        <span class="form-select">
          <select v-model="draft.orgType">
            <option value="">待机构选择</option>
            <option v-for="item in INSTITUTION_TYPES" :key="item" :value="item">{{ item }}</option>
          </select>
          <AppIcon name="chevronDown" :size="14" />
        </span>
      </label>
      <div class="form-grid-2">
        <label class="form-field">
          <span>联系人手机</span>
          <input v-model.trim="draft.contactPhone" type="tel" maxlength="11" placeholder="默认同登录手机号" />
        </label>
        <label class="form-field">
          <span>通知邮箱</span>
          <input v-model.trim="draft.email" type="email" placeholder="由机构登录后完善" />
        </label>
      </div>
      <div class="switch-row">
        <span><strong>允许登录</strong><small>停用后该手机号无法进入机构端</small></span>
        <input v-model="draft.active" type="checkbox" />
      </div>
      <p class="detail-note">机构登录后必须补全机构名称、机构类型、联系人手机与通知邮箱。</p>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="editorOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="save">保存白名单</button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { INSTITUTION_TYPES } from "@/constants";
import { useBookingStore } from "@/stores/booking";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import BottomSheet from "@/components/BottomSheet.vue";
import EmptyState from "@/components/EmptyState.vue";

const session = useSessionStore();
const booking = useBookingStore();
const ui = useUiStore();
const search = ref("");
const editorOpen = ref(false);
const draft = reactive({
  originalPhone: "",
  phone: "",
  name: "",
  orgName: "",
  orgType: "",
  contactPhone: "",
  email: "",
  active: true
});
const accounts = computed(() => {
  const q = search.value.toLowerCase();
  return session.institutionAccounts
    .filter(
      (item) =>
        !q ||
        `${item.phone} ${item.name} ${item.orgName || ""}`.toLowerCase().includes(q)
    )
    .sort((a, b) => b.updatedAt?.localeCompare(a.updatedAt || "") || 0);
});

function formatPhone(value) {
  return value ? `${value.slice(0, 3)} ${value.slice(3, 7)} ${value.slice(7)}` : "";
}

function openNew() {
  Object.assign(draft, {
    originalPhone: "",
    phone: "",
    name: "",
    orgName: "",
    orgType: "",
    contactPhone: "",
    email: "",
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
</script>
