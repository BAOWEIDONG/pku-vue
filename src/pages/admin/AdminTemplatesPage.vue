<template>
  <div class="screen admin-templates-page">
    <PageHeader
      title="运营方案模版"
      eyebrow="一键导入活动方案"
      subtitle="模版仅填充院方字段；场地与详细地址仍由机构填写"
      :back="false"
    >
      <template #actions>
        <button type="button" class="icon-button" @click="openNew">
          <AppIcon name="plus" :size="20" />
        </button>
      </template>
    </PageHeader>
    <div class="template-list section-gutter">
      <article v-for="item in templates" :key="item.id" class="template-card">
        <div class="template-card__head">
          <span><AppIcon name="file" :size="20" /></span>
          <div>
            <strong>{{ item.name }}</strong>
            <small>{{ item.hospitalId ? catalog.hospitalById(item.hospitalId)?.name : "平台通用" }}</small>
          </div>
          <button type="button" @click="edit(item)"><AppIcon name="edit" :size="17" /></button>
        </div>
        <p>{{ item.fields.activityTheme }}</p>
        <div class="template-card__meta">
          <span>活动时间：全天</span>
          <span>{{ item.fields.team || "未设置项目组" }}</span>
        </div>
        <div class="template-card__actions">
          <button type="button" @click="edit(item)">编辑</button>
          <button type="button" class="is-danger" @click="remove(item)">删除</button>
        </div>
      </article>
    </div>
    <EmptyState
      v-if="!templates.length"
      title="暂无方案模版"
      description="新增模版后，医院运营在编辑活动方案时即可一键导入。"
      icon="file"
    />
    <BottomSheet v-model="editorOpen" :title="draft.id ? '编辑方案模版' : '新增方案模版'" eyebrow="院方运营自定义">
      <label class="form-field">
        <span>模版名称 <em>*</em></span>
        <input v-model.trim="draft.name" placeholder="如：标准入企健康讲座" />
      </label>
      <label v-if="session.isSuperadmin" class="form-field">
        <span>适用医院</span>
        <span class="form-select">
          <select v-model="draft.hospitalId">
            <option value="">平台通用</option>
            <option v-for="item in catalog.activeHospitals" :key="item.id" :value="item.id">{{ item.name }}</option>
          </select>
          <AppIcon name="chevronDown" :size="14" />
        </span>
      </label>
      <label class="form-field">
        <span>默认活动主题</span>
        <input v-model.trim="draft.fields.activityTheme" />
      </label>
      <label class="form-field">
        <span>课题大纲</span>
        <textarea v-model.trim="draft.fields.outline" rows="5"></textarea>
      </label>
      <label class="form-field">
        <span>活动流程</span>
        <textarea v-model.trim="draft.fields.agenda" rows="6"></textarea>
      </label>
      <label class="form-field">
        <span>项目组成员</span>
        <textarea v-model.trim="draft.fields.team" rows="3"></textarea>
      </label>
      <label class="form-field">
        <span>院方说明</span>
        <textarea v-model.trim="draft.fields.notes" rows="3"></textarea>
      </label>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="editorOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="save">保存模版</button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import BottomSheet from "@/components/BottomSheet.vue";
import EmptyState from "@/components/EmptyState.vue";

const booking = useBookingStore();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const editorOpen = ref(false);
const draft = reactive({
  id: "",
  name: "",
  hospitalId: session.isSuperadmin ? "" : session.adminHospitalId,
  fields: {
    activityTheme: "",
    outline: "",
    agenda: "",
    team: "",
    notes: ""
  }
});
const templates = computed(() =>
  booking.planTemplates.filter(
    (item) =>
      session.isSuperadmin ||
      !item.hospitalId ||
      item.hospitalId === session.adminHospitalId
  )
);

function openNew() {
  Object.assign(draft, {
    id: "",
    name: "",
    hospitalId: session.isSuperadmin ? "" : session.adminHospitalId,
    fields: {
      activityTheme: "",
      outline: "",
      agenda: "",
      team: "",
      notes: ""
    }
  });
  editorOpen.value = true;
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
    hospitalId: session.isSuperadmin
      ? draft.hospitalId
      : session.adminHospitalId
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
</script>
