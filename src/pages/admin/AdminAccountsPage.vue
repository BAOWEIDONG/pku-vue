<template>
  <div class="screen admin-accounts-page">
    <PageHeader
      title="账号管理"
      eyebrow="超级管理员 / 集团数据查看员 / 医院运营"
      subtitle="超级管理员拥有全部权限；集团数据查看员只读全部数据；医院运营仅处理本院项目"
      :back="false"
    >
      <template #actions>
        <button v-if="session.canEditAdmin && session.isSuperadmin" type="button" class="icon-button" @click="openNewSuper">
          <AppIcon name="plus" :size="20" />
        </button>
      </template>
    </PageHeader>
    <section class="account-role-note section-gutter">
      <div><span><AppIcon name="shield" :size="20" /></span><strong>超级管理员</strong><small>全部医院、专家、号源、需求池与管理权限</small></div>
      <div><span><AppIcon name="search" :size="20" /></span><strong>集团数据查看员</strong><small>查看全部医院与项目数据，不可新增、编辑、保存或停用</small></div>
      <div><span><AppIcon name="briefcase" :size="20" /></span><strong>项目负责人</strong><small>本院接单、方案制作、号源与专家维护</small></div>
    </section>
    <section v-if="session.hasGlobalAdminScope" class="account-section section-gutter">
      <div class="section-head">
        <div><h2>超级管理员</h2><p>系统必须至少保留 1 个启用账号</p></div>
        <button v-if="session.isSuperadmin" type="button" class="text-link" @click="openNewSuper">新增超管</button>
      </div>
      <div class="account-list">
        <article v-for="item in superAccounts" :key="item.username" class="account-card">
          <span class="account-card__avatar">{{ item.name.slice(-2) }}</span>
          <div class="account-card__copy">
            <strong>{{ item.name }}</strong>
            <p>{{ item.username }} · {{ item.phone }}</p>
            <span class="account-role-badge is-super">超级管理员</span>
          </div>
          <div class="account-card__actions">
            <span v-if="!session.canEditAdmin" class="account-state" :class="{ 'is-off': item.active === false }">
              {{ item.active === false ? "已停用" : "使用中" }}
            </span>
            <button v-if="session.canEditAdmin" type="button" @click="edit(item)"><AppIcon name="edit" :size="15" /></button>
            <button
              v-if="session.canEditAdmin"
              type="button"
              :class="{ 'is-off': item.active === false }"
              @click="toggle(item)"
            >
              {{ item.active === false ? "启用" : "停用" }}
            </button>
          </div>
        </article>
      </div>
    </section>
    <section v-if="session.hasGlobalAdminScope" class="account-section section-gutter">
      <div class="section-head">
        <div><h2>集团数据查看员</h2><p>拥有与超级管理员相同的查看范围，仅可查看数据</p></div>
        <button v-if="session.isSuperadmin" type="button" class="text-link" @click="openNewViewer">
          新增查看员
        </button>
      </div>
      <div v-if="viewerAccounts.length" class="account-list">
        <article v-for="item in viewerAccounts" :key="item.username" class="account-card">
          <span class="account-card__avatar is-viewer">{{ item.name.slice(-2) }}</span>
          <div class="account-card__copy">
            <strong>{{ item.name }}</strong>
            <p>{{ item.username }} · {{ item.phone }}</p>
            <span class="account-role-badge is-viewer">集团数据查看员 · 只读</span>
          </div>
          <div class="account-card__actions">
            <span v-if="!session.canEditAdmin" class="account-state" :class="{ 'is-off': item.active === false }">
              {{ item.active === false ? "已停用" : "使用中" }}
            </span>
            <button v-if="session.canEditAdmin" type="button" @click="edit(item)"><AppIcon name="edit" :size="15" /></button>
            <button
              v-if="session.canEditAdmin"
              type="button"
              :class="{ 'is-off': item.active === false }"
              @click="toggle(item)"
            >
              {{ item.active === false ? "启用" : "停用" }}
            </button>
          </div>
        </article>
      </div>
      <p v-else class="inline-empty small">
        暂无只读账号。超级管理员可配置供集团企康办查看数据的账号。
      </p>
    </section>
    <section class="account-section section-gutter">
      <div class="section-head">
        <div><h2>医院运营账号</h2><p>每家医院可配置多名项目负责人</p></div>
      </div>
      <div class="hospital-account-groups">
        <article v-for="hospital in visibleHospitals" :key="hospital.id" class="hospital-account-group">
          <div class="hospital-account-group__head">
            <div>
              <strong>{{ hospital.name }}</strong>
              <small>{{ accountsFor(hospital.id).length }} 个运营账号</small>
            </div>
            <button
              v-if="session.canEditAdmin && session.isSuperadmin"
              type="button"
              class="text-link"
              @click="openNewOperator(hospital.id)"
            >
              <AppIcon name="plus" :size="13" /> 添加账号
            </button>
          </div>
          <div v-if="accountsFor(hospital.id).length" class="account-list">
            <article v-for="item in accountsFor(hospital.id)" :key="item.username" class="account-card is-compact">
              <span class="account-card__avatar">{{ item.name.slice(-2) }}</span>
              <div class="account-card__copy">
                <strong>{{ item.name }}</strong>
                <p>{{ item.username }} · {{ item.phone }}</p>
              </div>
              <div class="account-card__actions">
                <button v-if="session.canEditAdmin && session.isSuperadmin" type="button" @click="edit(item)"><AppIcon name="edit" :size="15" /></button>
                <button
                  v-if="session.canEditAdmin && session.isSuperadmin"
                  type="button"
                  :class="{ 'is-off': item.active === false }"
                  @click="toggle(item)"
                >
                  {{ item.active === false ? "启用" : "停用" }}
                </button>
                <span v-else class="account-state" :class="{ 'is-off': item.active === false }">
                  {{ item.active === false ? "已停用" : "使用中" }}
                </span>
              </div>
            </article>
          </div>
          <p v-else class="inline-empty small">暂无运营账号，已分配账号才可登录院方工作台。</p>
        </article>
      </div>
    </section>
    <BottomSheet v-model="editorOpen" :title="draft.originalUsername ? '编辑院方账号' : '新增院方账号'" eyebrow="角色与医院权限">
      <div class="form-grid-2">
        <label class="form-field">
          <span>登录账号 <em>*</em></span>
          <input v-model.trim="draft.username" :disabled="Boolean(draft.originalUsername)" placeholder="如：pkuih02" />
        </label>
        <label class="form-field">
          <span>姓名 <em>*</em></span>
          <input v-model.trim="draft.name" placeholder="项目人员姓名" />
        </label>
      </div>
      <label class="form-field">
        <span>手机号 <em>*</em></span>
        <input v-model.trim="draft.phone" type="tel" maxlength="11" />
        <small>院方处理预约时自动带入本人姓名与手机号。</small>
      </label>
      <label class="form-field">
        <span>角色 <em>*</em></span>
        <AppSelect
          v-model="draft.role"
          :options="roleOptions"
          title="选择角色"
          @change="onRoleChange"
        />
      </label>
      <label v-if="draft.role === 'operator'" class="form-field">
        <span>绑定医院 <em>*</em></span>
        <AppSelect
          v-model="draft.hospitalId"
          :options="hospitalOptions"
          placeholder="请选择医院"
          title="选择绑定医院"
        />
      </label>
      <label class="form-field">
        <span>{{ draft.originalUsername ? "重置密码" : "初始密码" }} <em v-if="!draft.originalUsername">*</em></span>
        <input v-model="draft.password" type="text" placeholder="至少 6 位" />
      </label>
      <div class="switch-row">
        <span><strong>账号启用</strong><small>停用后无法登录，但历史项目保留</small></span>
        <input v-model="draft.active" type="checkbox" />
      </div>
      <p v-if="draft.role === 'superadmin'" class="account-superadmin-lock">
        <AppIcon name="alert" :size="15" />
        系统至少保留一个启用超管；当前登录超管不能停用。
      </p>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="editorOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="save">保存账号</button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { usePageScroll } from "@/composables/usePageScroll";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import AppIcon from "@/components/AppIcon.vue";
import AppSelect from "@/components/AppSelect.vue";
import PageHeader from "@/components/PageHeader.vue";
import BottomSheet from "@/components/BottomSheet.vue";

defineOptions({ name: "AdminAccounts" });
usePageScroll("AdminAccounts");

const session = useSessionStore();
const catalog = useCatalogStore();
const booking = useBookingStore();
const ui = useUiStore();
const roleOptions = computed(() => [
  { value: "operator", label: "医院运营 / 项目负责人" },
  ...(session.isSuperadmin
    ? [
        { value: "viewer", label: "集团数据查看员（只读）" },
        { value: "superadmin", label: "超级管理员" }
      ]
    : [])
]);
const hospitalOptions = computed(() =>
  catalog.activeHospitals.map((hospital) => ({
    value: hospital.id,
    label: hospital.name
  }))
);
const editorOpen = ref(false);
const draft = reactive({
  originalUsername: "",
  username: "",
  password: "",
  name: "",
  phone: "",
  role: "operator",
  hospitalId: "",
  active: true
});
const superAccounts = computed(() =>
  session.adminAccounts.filter((item) => item.role === "superadmin")
);
const viewerAccounts = computed(() =>
  session.adminAccounts.filter((item) => item.role === "viewer")
);
const visibleHospitals = computed(() => {
  if (session.hasGlobalAdminScope) return catalog.activeHospitals;
  return catalog.activeHospitals.filter(
    (item) => item.id === session.adminHospitalId
  );
});

function accountsFor(hospitalId) {
  return session.adminAccounts.filter(
    (item) => item.role === "operator" && item.hospitalId === hospitalId
  );
}

function resetDraft() {
  Object.assign(draft, {
    originalUsername: "",
    username: "",
    password: "",
    name: "",
    phone: "",
    role: "operator",
    hospitalId: session.isSuperadmin ? "" : session.adminHospitalId,
    active: true
  });
}

function openNewSuper() {
  resetDraft();
  draft.role = "superadmin";
  editorOpen.value = true;
}

function openNewViewer() {
  resetDraft();
  draft.role = "viewer";
  editorOpen.value = true;
}

function openNewOperator(hospitalId) {
  resetDraft();
  draft.hospitalId = hospitalId;
  editorOpen.value = true;
}

function edit(item) {
  Object.assign(draft, {
    ...item,
    originalUsername: item.username,
    password: ""
  });
  editorOpen.value = true;
}

function onRoleChange() {
  if (draft.role !== "operator") draft.hospitalId = "";
}

async function save() {
  const result = await session.saveAdminAccount({
    ...draft,
    username: draft.username
  });
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  booking.logOperation(
    draft.originalUsername ? "编辑院方账号" : "新增院方账号",
    `${result.account.name} · ${result.account.role} · ${
      catalog.hospitalById(result.account.hospitalId)?.name ||
      (result.account.role === "viewer" ? "集团全量只读" : "全量权限")
    }`,
    { entityType: "admin_account", entityId: result.account.username }
  );
  editorOpen.value = false;
  ui.success("账号已保存");
}

async function toggle(item) {
  const result = await session.toggleAdminActive(item.username);
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  ui.success(item.active === false ? "账号已启用" : "账号已停用");
}
</script>
