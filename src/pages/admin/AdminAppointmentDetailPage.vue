<template>
  <div v-if="appointment" class="screen admin-appointment-detail">
    <PageHeader
      title="项目详情"
      :eyebrow="appointment.code"
      :subtitle="appointment.orgName"
      fallback="/admin/appointments"
    >
      <template #actions>
        <span class="status-pill" :class="status.cls">{{ status.label }}</span>
      </template>
    </PageHeader>

    <section class="admin-project-head section-gutter">
      <span class="admin-project-head__service">{{ appointment.serviceType }}</span>
      <h1>{{ appointment.activityTheme }}</h1>
      <div class="admin-project-head__org">
        <span>{{ appointment.orgName.slice(0, 2) }}</span>
        <div>
          <strong>{{ appointment.orgName }}</strong>
          <p>{{ appointment.contactName }} · {{ appointment.contactPhone }}</p>
        </div>
        <a :href="`tel:${appointment.contactPhone}`" class="owner-call">
          <AppIcon name="phone" :size="18" /> 拨打
        </a>
      </div>
      <div class="admin-project-head__meta">
        <span><AppIcon name="hospital" :size="14" /><strong>{{ appointment.hospitalName }}</strong></span>
        <span><AppIcon name="user" :size="14" />{{ appointment.doctorName }}</span>
        <span><AppIcon name="calendar" :size="14" />{{ formatDateZh(appointment.date) }}</span>
      </div>
    </section>

    <section v-if="appointment.status === 'pending'" class="accept-order-card section-gutter">
      <div>
        <span><AppIcon name="clock" :size="20" /></span>
        <div>
          <strong>该项目等待接单</strong>
          <p>点击接单后，当前登录账号自动成为项目对接人，无需再选择负责人。</p>
        </div>
      </div>
      <button type="button" class="btn btn--primary btn--block" @click="accept">
        接单并成为项目负责人
        <AppIcon name="arrowRight" :size="16" />
      </button>
    </section>
    <section v-else class="owner-card section-gutter owner-card--wide">
      <span>{{ appointment.projectOwner?.name?.slice(-2) }}</span>
      <div>
        <small>项目对接人</small>
        <strong>{{ appointment.projectOwner?.name }}</strong>
        <p>{{ appointment.projectOwner?.phone }}</p>
      </div>
      <a class="owner-call" :href="`tel:${appointment.projectOwner?.phone}`">
        <AppIcon name="phone" :size="18" /> 拨打
      </a>
    </section>

    <section class="detail-card section-gutter">
      <div class="detail-card__title is-row">
        <span><AppIcon name="location" :size="18" /> 机构填写的活动地址</span>
        <small>机构维护</small>
      </div>
      <div class="location-detail">
        <strong>{{ appointment.province }} {{ appointment.city }}</strong>
        <p v-if="appointment.venueName" class="location-venue">
          {{ appointment.venueName }}
        </p>
        <p>{{ appointment.address || "机构暂未填写" }}</p>
      </div>
      <p class="detail-note">
        场地名称与详细地址由机构填写。院方不在方案编辑中直接修改；如机构更新地址，方案会进入待重新确认。
      </p>
    </section>

    <section class="detail-card section-gutter plan-editor-card">
      <div class="detail-card__title is-row">
        <span><AppIcon name="file" :size="18" /> 活动方案</span>
        <label v-if="templates.length" class="template-picker">
          <select @change="applyTemplate">
            <option value="">导入方案模版</option>
            <option v-for="item in templates" :key="item.id" :value="item.id">
              {{ item.name }}
            </option>
          </select>
          <AppIcon name="chevronDown" :size="14" />
        </label>
      </div>
      <div class="admin-plan-form">
        <label class="form-field">
          <span>活动主题 <em>*</em></span>
          <input v-model.trim="planDraft.activityTheme" placeholder="院方可结合机构需求完善" />
        </label>
        <label class="form-field">
          <span>活动时间</span>
          <input value="全天（1 天）" disabled />
          <small>号源按整天预留，不区分上午/下午，已考虑往返路程。</small>
        </label>
        <label class="form-field">
          <span>课题大纲 <em>*</em></span>
          <textarea v-model.trim="planDraft.outline" rows="5" placeholder="课程要点、适宜人群与互动安排"></textarea>
        </label>
        <label class="form-field">
          <span>活动流程 <em>*</em></span>
          <textarea v-model.trim="planDraft.agenda" rows="6" placeholder="签到、开场、讲座、问答、咨询等时间安排"></textarea>
        </label>
        <label class="form-field">
          <span>项目组成员 <em>*</em></span>
          <textarea v-model.trim="planDraft.team" rows="3" placeholder="项目负责人、专家助理、现场支持人员"></textarea>
        </label>
        <label class="form-field">
          <span>院方说明</span>
          <textarea v-model.trim="planDraft.notes" rows="3" placeholder="需机构配合的准备事项"></textarea>
        </label>
        <div class="attachment-uploader">
          <div class="attachment-uploader__head">
            <strong>方案附件</strong>
            <small>支持 PDF、PPT、PPTX，单文件不超过 20MB</small>
          </div>
          <div v-if="planDraft.attachments.length" class="attachment-list">
            <div v-for="file in planDraft.attachments" :key="file.key" class="attachment-item">
              <span><AppIcon name="file" :size="19" /></span>
              <div>
                <strong>{{ file.name }}</strong>
                <small>{{ formatFileSize(file.size) }}</small>
              </div>
              <button type="button" @click="previewFile(file)"><AppIcon name="search" :size="16" /></button>
              <button type="button" @click="removeFile(file)"><AppIcon name="trash" :size="16" /></button>
            </div>
          </div>
          <label class="upload-button">
            <input
              type="file"
              accept=".pdf,.ppt,.pptx,application/pdf"
              multiple
              @change="uploadFiles"
            />
            <AppIcon name="plus" :size="16" />
            上传 PDF / PPT 附件
          </label>
        </div>
      </div>
    </section>

    <section class="detail-card section-gutter internal-note-card">
      <div class="detail-card__title is-row">
        <span><AppIcon name="lock" :size="18" /> 内部备注</span>
        <button type="button" class="text-link" @click="startNoteEdit">
          {{ noteEditing ? "取消" : internalNote ? "编辑" : "添加" }}
        </button>
      </div>
      <template v-if="noteEditing">
        <textarea
          v-model.trim="internalDraft"
          rows="4"
          class="internal-note-input"
          placeholder="仅院方运营可见，用于记录沟通与执行信息"
        ></textarea>
        <button type="button" class="btn btn--soft btn--sm" @click="saveInternalNote">
          保存内部备注
        </button>
      </template>
      <template v-else-if="internalNote">
        <p class="internal-note-display">{{ internalNote }}</p>
      </template>
      <div v-else class="inline-empty small">暂未添加内部备注。</div>
    </section>

    <section v-if="appointment.plan" class="detail-card section-gutter push-card">
      <div class="detail-card__title is-row">
        <span><AppIcon name="send" :size="18" /> 推送通知</span>
        <span
          class="push-status"
          :class="{ 'is-pending': !hasCopied('sms') || !hasCopied('email') }"
        >
          {{ hasCopied("sms") && hasCopied("email") ? "已复制" : "待复制推送" }}
        </span>
      </div>
      <div class="push-tabs">
        <button type="button" :class="{ 'is-active': pushChannel === 'sms' }" @click="pushChannel = 'sms'">短信文案</button>
        <button type="button" :class="{ 'is-active': pushChannel === 'email' }" @click="pushChannel = 'email'">邮件文案</button>
      </div>
      <template v-if="pushChannel === 'sms'">
        <div class="push-recipient">
          <span>发送至 {{ appointment.contactName }}</span>
          <a :href="`tel:${appointment.contactPhone}`">{{ appointment.contactPhone }}</a>
        </div>
        <p class="push-content">{{ smsMessage }}</p>
        <button type="button" class="btn btn--primary btn--block" @click="copySms">
          <AppIcon name="copy" :size="16" />
          {{ hasCopied("sms") ? "再次复制手机号与短信" : "复制手机号与短信" }}
        </button>
      </template>
      <template v-else>
        <div class="push-recipient">
          <span>发送至</span>
          <a :href="`mailto:${emailMessage.to}`">{{ emailMessage.to }}</a>
        </div>
        <div class="email-subject">{{ emailMessage.subject }}</div>
        <p class="push-content">{{ emailMessage.body }}</p>
        <button type="button" class="btn btn--primary btn--block" @click="copyEmail">
          <AppIcon name="mail" :size="16" />
          {{ hasCopied("email") ? "再次复制邮件内容" : "复制邮件内容" }}
        </button>
      </template>
      <p class="detail-note">平台不直接调用短信/邮件网关。复制即视为已完成推送，方案再次更新后需重新复制。</p>
    </section>

    <section class="detail-card section-gutter">
      <div class="detail-card__title"><span><AppIcon name="history" :size="18" /> 项目记录</span></div>
      <div class="timeline">
        <div v-for="(item, index) in appointment.history" :key="`${item.at}-${index}`">
          <i></i>
          <span><strong>{{ item.action }}</strong><p>{{ item.detail }}</p><small>{{ item.actor }} · {{ formatDateTime(item.at) }}</small></span>
        </div>
      </div>
    </section>

    <div v-if="appointment.status !== 'pending'" class="admin-detail-actions">
      <button
        v-if="appointment.status === 'confirmed'"
        type="button"
        class="btn btn--ghost"
        @click="complete"
      >
        标记活动完成
      </button>
      <button
        v-if="['planning', 'revision', 'review', 'confirmed'].includes(appointment.status)"
        type="button"
        class="btn btn--ghost"
        @click="savePlan(true)"
      >
        保存草稿
      </button>
      <button
        v-if="['planning', 'revision', 'review', 'confirmed'].includes(appointment.status)"
        type="button"
        class="btn btn--primary"
        @click="savePlan(false)"
      >
        {{
          ["review", "confirmed"].includes(appointment.status)
            ? "更新并重新发起确认"
            : "发送机构确认"
        }}
        <AppIcon name="send" :size="16" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { APPOINTMENT_STATUS } from "@/constants";
import {
  formatFileSize,
  getAttachment,
  openAttachment,
  putAttachment,
  removeAttachment
} from "@/services/attachments";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { copyText } from "@/utils/clipboard";
import { formatDateZh, formatDateTime } from "@/utils/date";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";

const route = useRoute();
const booking = useBookingStore();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const noteEditing = ref(false);
const internalDraft = ref("");
const pushChannel = ref("sms");
const appointment = computed(() =>
  booking.appointmentById(String(route.params.id))
);
const status = computed(
  () =>
    APPOINTMENT_STATUS[appointment.value?.status] ||
    APPOINTMENT_STATUS.pending
);
const internalNote = computed(() => appointment.value?.internalNote || "");
const templates = computed(() =>
  booking.availableTemplates(appointment.value?.hospitalId)
);
const planDraft = reactive({
  activityTheme: "",
  time: "全天",
  outline: "",
  agenda: "",
  team: "",
  notes: "",
  attachments: []
});
const smsMessage = computed(() =>
  appointment.value ? booking.buildPushMessage(appointment.value, "sms") : ""
);
const emailMessage = computed(() =>
  appointment.value
    ? booking.buildPushMessage(appointment.value, "email")
    : { to: "", subject: "", body: "" }
);

watch(
  appointment,
  (value) => {
    if (!value) return;
    internalDraft.value = value.internalNote || "";
    Object.assign(planDraft, {
      activityTheme: value.plan?.activityTheme || value.activityTheme || "",
      time: value.plan?.time || "全天",
      outline: value.plan?.outline || "",
      agenda: value.plan?.agenda || "",
      team:
        value.plan?.team ||
        `项目负责人：${value.projectOwner?.name || session.currentAdmin?.name || ""}；专家助理`,
      notes: value.plan?.notes || "",
      attachments: [...(value.plan?.attachments || [])]
    });
  },
  { immediate: true }
);

async function accept() {
  const result = await booking.acceptAppointment(appointment.value.id);
  if (!result.ok) ui.error(result.message);
  else ui.success("接单成功，您已成为项目负责人");
}

function applyTemplate(event) {
  const id = event.target.value;
  event.target.value = "";
  const template = templates.value.find((item) => item.id === id);
  if (!template) return;
  Object.assign(planDraft, {
    ...planDraft,
    activityTheme: template.fields.activityTheme || planDraft.activityTheme,
    time: "全天",
    outline: template.fields.outline || "",
    agenda: template.fields.agenda || "",
    team: template.fields.team || "",
    notes: template.fields.notes || ""
  });
  ui.success(`已导入「${template.name}」`);
}

function validatePlan() {
  if (!planDraft.activityTheme.trim()) return "请填写活动主题。";
  if (!planDraft.outline.trim()) return "请填写课题大纲。";
  if (!planDraft.agenda.trim()) return "请填写活动流程。";
  if (!planDraft.team.trim()) return "请填写项目组成员。";
  return "";
}

async function savePlan(draft) {
  if (!draft) {
    const message = validatePlan();
    if (message) {
      ui.error(message);
      return;
    }
  }
  const result = await booking.savePlan(
    appointment.value.id,
    { ...planDraft, time: "全天" },
    { draft }
  );
  if (!result.ok) ui.error(result.message);
  else ui.success(draft ? "方案草稿已保存" : "方案已发送机构确认");
}

async function uploadFiles(event) {
  const files = [...(event.target.files || [])];
  event.target.value = "";
  for (const file of files) {
    const error = booking.validateAttachment(file);
    if (error) {
      ui.error(`${file.name}：${error}`);
      continue;
    }
    try {
      const meta = await putAttachment(file);
      planDraft.attachments.push(meta);
      ui.success(`${file.name} 已上传`);
    } catch (error) {
      ui.error(error.message);
    }
  }
}

async function previewFile(file) {
  try {
    await openAttachment(file);
    if (!/\.pdf$/i.test(file.name)) {
      ui.success("文件已下载，请使用 WPS 或 PowerPoint 打开。");
    }
  } catch (error) {
    ui.error(error.message);
  }
}

async function removeFile(file) {
  planDraft.attachments = planDraft.attachments.filter(
    (item) => item.key !== file.key
  );
  try {
    await removeAttachment(file.key);
  } catch {
    // Metadata cleanup is enough if the file was already removed.
  }
}

function startNoteEdit() {
  if (noteEditing.value) {
    noteEditing.value = false;
    internalDraft.value = internalNote.value;
  } else {
    internalDraft.value = internalNote.value;
    noteEditing.value = true;
  }
}

async function saveInternalNote() {
  const result = await booking.saveInternalNote(
    appointment.value.id,
    internalDraft.value
  );
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  noteEditing.value = false;
  ui.success("内部备注已保存");
}

async function copySms() {
  const copied = await copyText(
    `${appointment.value.contactPhone}\n${smsMessage.value}`
  );
  booking.markPushCopied(appointment.value.id, "sms");
  if (copied) {
    ui.success("手机号与短信文案已复制");
  } else {
    ui.success("文案已生成，请长按选择复制");
  }
}

async function copyEmail() {
  const copied = await copyText(
    `收件人：${emailMessage.value.to}\n主题：${emailMessage.value.subject}\n\n${emailMessage.value.body}`
  );
  booking.markPushCopied(appointment.value.id, "email");
  if (copied) {
    ui.success("邮件内容已复制");
  } else {
    ui.success("邮件内容已生成，请长按选择复制");
  }
}

function hasCopied(channel) {
  return booking.hasCopied(appointment.value.id, channel);
}

async function complete() {
  const ok = await ui.confirm({
    title: "标记活动完成",
    message: "确认活动已经执行完成？完成后项目将进入归档状态。",
    confirmText: "确认完成"
  });
  if (!ok) return;
  const result = await booking.completeAppointment(appointment.value.id);
  if (!result.ok) ui.error(result.message);
  else ui.success("项目已标记完成");
}
</script>
