<template>
  <div class="admin-templates-page">
    <div v-if="session.isSuperadmin" class="admin-scope">
      <label><AppIcon name="building" :size="13" /> 医院范围</label>
      <select :value="hospitalId" @change="onHospitalChange">
        <option value="" disabled>请选择医院</option>
        <option v-for="item in catalog.activeHospitals" :key="item.id" :value="item.id">
          {{ item.name }}
        </option>
      </select>
    </div>

    <div v-if="!hospitalId" class="empty-state">
      <span class="empty-state__icon"><AppIcon name="building" :size="26" /></span>
      <h3>请选择医院</h3>
      <p>超级管理员需先选择医院，再维护该院方案模版。</p>
    </div>

    <template v-else>
    <p class="admin-hint">
      <AppIcon name="clipboard" :size="12" />
      模版保存活动主题、服务类型、课题大纲、流程、项目组与确认说明；具体日期、地点和项目对接人按每场预约自动带入，场地与详细地址由机构填写。
    </p>

    <div class="plan-template-list">
      <article v-for="item in templates" :key="item.id" class="plan-template-card">
        <div class="plan-template-card__top">
          <span>{{ item.serviceType || "讲座" }}</span>
          <strong>{{ item.name }}</strong>
          <small>更新于 {{ formatDateTime(item.updatedAt || item.createdAt) || "刚刚" }}</small>
        </div>
        <p v-if="item.fields.activityTheme" class="plan-template-card__topic">
          <AppIcon name="sparkles" :size="12" />
          {{ item.fields.activityTheme }}
        </p>
        <p class="plan-template-card__preview">
          {{ preview(item.fields.outline || item.fields.agenda || item.fields.notes) }}
        </p>
        <div class="plan-template-card__meta">
          <span><AppIcon name="users" :size="11" /> {{ item.fields.team || "未设置项目组" }}</span>
        </div>
        <div class="plan-template-card__actions">
          <button class="btn btn--ghost btn--sm" type="button" @click="edit(item)">
            <AppIcon name="edit" :size="12" />
            编辑
          </button>
          <button class="text-link text-link--danger" type="button" @click="remove(item)">
            删除
          </button>
        </div>
      </article>
    </div>

    <div v-if="!templates.length" class="empty-state">
      <span class="empty-state__icon"><AppIcon name="clipboard" :size="26" /></span>
      <h3>暂未配置方案模版</h3>
      <p>新增后，运营人员在处理预约时可一键导入。</p>
    </div>
    </template>

    <BottomSheet v-model="editorOpen" :title="draft.id ? '编辑方案模版' : '新增方案模版'" eyebrow="院方运营自定义">
      <div class="template-form-note">
        <AppIcon name="clock" :size="13" />
        活动时长统一按 1 天安排；模版不保存具体日期、地点与项目对接人，场地和详细地址由机构填写。
      </div>
      <label class="form-field">
        <span>模版名称 <em>*</em></span>
        <input v-model.trim="draft.name" placeholder="如：标准讲座方案" />
      </label>
      <label class="form-field">
        <span>服务类型</span>
        <span class="form-select">
          <select v-model="draft.serviceType">
            <option v-for="service in services" :key="service.id" :value="service.id">{{ service.label }}</option>
          </select>
          <AppIcon name="chevronDown" :size="14" />
        </span>
      </label>
      <label class="form-field">
        <span>默认活动主题</span>
        <input v-model.trim="draft.fields.activityTheme" placeholder="可留空，导入后再按预约填写" />
      </label>
      <label class="form-field">
        <span>课题大纲</span>
        <textarea v-model.trim="draft.fields.outline" rows="5" placeholder="填写课题章节、重点内容与现场安排"></textarea>
      </label>
      <label class="form-field">
        <span>活动流程</span>
        <textarea v-model.trim="draft.fields.agenda" rows="5" placeholder="填写签到、分享、问答、咨询等流程"></textarea>
      </label>
      <label class="form-field">
        <span>项目组成员</span>
        <input v-model.trim="draft.fields.team" placeholder="如：院方项目负责人、现场执行" />
      </label>
      <label class="form-field">
        <span>发给机构的确认说明</span>
        <textarea v-model.trim="draft.fields.notes" rows="3" placeholder="填写需要机构确认的时间、场地、人数与注意事项"></textarea>
      </label>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="editorOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="save">
          保存模版
          <AppIcon name="check" :size="14" />
        </button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from "vue";
import { SERVICES } from "@/constants";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { useAdminScope } from "@/composables/useAdminScope";
import { usePageScroll } from "@/composables/usePageScroll";
import { formatDateTime } from "@/utils/date";
import AppIcon from "@/components/AppIcon.vue";
import BottomSheet from "@/components/BottomSheet.vue";

defineOptions({ name: "AdminTemplates" });
usePageScroll("AdminTemplates");

const booking = useBookingStore();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const { scopeHospitalId: hospitalId, setScope } =
  useAdminScope("AdminTemplates");
const services = SERVICES;
const editorOpen = ref(false);
const emptyDraft = () => ({
  id: "",
  name: "",
  serviceType: "讲座",
  hospitalId: hospitalId.value,
  fields: {
    activityTheme: "",
    outline: "",
    agenda: "",
    team: "",
    notes: ""
  }
});
const draft = reactive(emptyDraft());
const templates = computed(() =>
  booking.planTemplates.filter(
    (item) =>
      item.hospitalId === hospitalId.value ||
      !item.hospitalId
  )
);

function preview(value) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > 110 ? `${text.slice(0, 110)}…` : text || "暂未填写内容";
}

function openNew() {
  if (!hospitalId.value) {
    ui.error("请先选择医院。");
    return;
  }
  Object.assign(draft, emptyDraft());
  editorOpen.value = true;
}

function onHospitalChange(event) {
  setScope(event.target.value);
}

function edit(item) {
  Object.assign(draft, {
    ...item,
    fields: { ...item.fields }
  });
  editorOpen.value = true;
}

async function save() {
  if (!draft.name.trim()) {
    ui.error("请填写模版名称。");
    return;
  }
  const result = await booking.savePlanTemplate({
    ...draft,
    hospitalId: hospitalId.value
  });
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  editorOpen.value = false;
  ui.success("方案模版已保存");
}

async function remove(item) {
  const ok = await ui.confirm({
    title: "删除方案模版",
    message: `确认删除「${item.name}」？`,
    confirmText: "删除",
    danger: true
  });
  if (!ok) return;
  const removed = await booking.removePlanTemplate(item.id);
  if (removed && removed.ok === false) {
    ui.error(removed.message || "删除失败，请稍后重试。");
    return;
  }
  ui.success("模版已删除");
}

onMounted(() => window.addEventListener("admin:template-add", openNew));
onUnmounted(() => window.removeEventListener("admin:template-add", openNew));
</script>
