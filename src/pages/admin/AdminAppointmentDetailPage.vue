<template>
  <div v-if="appointment" class="screen admin-appointment-detail">
    <div class="sheet-backdrop" @click="closeDetail"></div>
    <section
      class="sheet admin-review-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="处理预约"
      @touchstart.passive="sheetTouch.onTouchStart"
      @touchmove="sheetTouch.onTouchMove"
      @touchend="sheetTouch.onTouchEnd"
    >
      <div class="sheet__grabber"></div>
      <div class="sheet__bar">
        <div>
          <h2>处理预约</h2>
          <p>{{ appointment.code || appointment.id }} · {{ appointment.hospitalName }}</p>
        </div>
        <button class="sheet__close" type="button" aria-label="关闭" @click="closeDetail">
          <AppIcon name="x" :size="15" />
        </button>
      </div>
      <div class="sheet__body">
        <div class="record-sheet__body">
          <div class="record-head">
            <div>
              <span class="record-head__tag">
                {{ appointment.serviceType }} · {{ appointment.hospitalName }}
              </span>
              <h1>{{ appointment.activityTheme }}</h1>
              <p>{{ formatDateZh(appointment.date) }} · {{ appointment.doctorName }}</p>
            </div>
            <span class="status-pill" :class="status.cls">{{ status.label }}</span>
          </div>

          <div v-if="isReadonly" class="readonly-note">
            <AppIcon name="shield" :size="14" />
            只读查看：可浏览预约与方案，不能接单、编辑方案、上传附件或记录推送。
          </div>

          <section class="info-card">
            <div class="info-row">
              <span>机构</span>
              <strong>{{ appointment.orgName }}</strong>
            </div>
            <div class="info-row">
              <span>下单人</span>
              <strong>
                {{ appointment.contactName }} ·
                <a :href="`tel:${appointment.contactPhone}`">{{ appointment.contactPhone }}</a>
              </strong>
            </div>
            <div v-if="appointment.email" class="info-row">
              <span>通知邮箱</span>
              <strong>{{ appointment.email }}</strong>
            </div>
            <div class="info-row">
              <span>活动地址</span>
              <strong>{{ addressText }}</strong>
            </div>
            <div class="info-row">
              <span>期望主题</span>
              <strong>{{ appointment.activityTheme }}</strong>
            </div>
            <div class="info-row">
              <span>期望日期</span>
              <strong>{{ formatDateZh(appointment.date) }} · 全天</strong>
            </div>
            <div class="info-row">
              <span>预约医生</span>
              <strong>{{ appointment.doctorName || "待确认" }}</strong>
            </div>
            <div class="info-row">
              <span>参与人群</span>
              <strong>{{ appointment.participants || "待沟通" }} · {{ appointment.estimatedPeople }} 人</strong>
            </div>
            <div v-if="appointment.topicTitle" class="info-row">
              <span>时令课题</span>
              <strong>{{ appointment.topicTitle }}</strong>
            </div>
            <div class="info-row">
              <span>项目对接人</span>
              <strong v-if="appointment.projectOwner">
                {{ appointment.projectOwner.name }} · {{ appointment.projectOwner.phone }}
              </strong>
              <strong v-else class="is-muted">尚未接单</strong>
            </div>
            <div v-if="appointment.clientNote" class="info-row info-row--block">
              <span>机构备注</span>
              <strong>{{ appointment.clientNote }}</strong>
            </div>
          </section>

          <section v-if="appointment.status === 'pending' && !isReadonly" class="accept-order-card">
            <div>
              <span><AppIcon name="clock" :size="20" /></span>
              <div>
                <strong>确认由你跟进这个项目</strong>
                <p>点击接单后，当前登录账号自动成为项目对接人，并带入方案与机构联系人。</p>
              </div>
            </div>
          </section>
          <section v-else-if="appointment.status !== 'pending'" class="owner-card owner-card--wide">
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

    <section v-if="appointment.status !== 'pending'" class="form-section-card plan-editor-card">
      <div class="form-section-title-row">
        <h2>活动方案</h2>
        <label v-if="templates.length && !isReadonly" class="template-picker">
          <AppSelect
            :model-value="''"
            :options="templateOptions"
            placeholder="导入方案模版"
            title="导入方案模版"
            variant="compact"
            @change="applyTemplate"
          />
        </label>
      </div>
      <div class="admin-plan-form">
        <label class="form-field">
          <span>活动主题 <em>*</em></span>
          <input v-model.trim="planDraft.activityTheme" :disabled="isReadonly" placeholder="院方可结合机构需求完善" />
        </label>
        <label class="form-field">
          <span>活动时间</span>
          <input value="全天（1 天）" disabled />
          <small>号源按整天预留，不区分上午/下午，已考虑往返路程。</small>
        </label>
        <label class="form-field">
          <span>课题大纲 <em>*</em></span>
          <textarea v-model.trim="planDraft.outline" :disabled="isReadonly" rows="5" placeholder="课程要点、适宜人群与互动安排"></textarea>
        </label>
        <label class="form-field">
          <span>活动流程 <em>*</em></span>
          <textarea v-model.trim="planDraft.agenda" :disabled="isReadonly" rows="6" placeholder="签到、开场、讲座、问答、咨询等时间安排"></textarea>
        </label>
        <label class="form-field">
          <span>项目组成员 <em>*</em></span>
          <textarea v-model.trim="planDraft.team" :disabled="isReadonly" rows="3" placeholder="项目负责人、专家助理、现场支持人员"></textarea>
        </label>
        <label class="form-field">
          <span>院方说明</span>
          <textarea v-model.trim="planDraft.notes" :disabled="isReadonly" rows="3" placeholder="需机构配合的准备事项"></textarea>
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
              <button v-if="!isReadonly" type="button" @click="removeFile(file)"><AppIcon name="trash" :size="16" /></button>
            </div>
          </div>
          <label v-if="!isReadonly" class="upload-button">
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

    <section v-if="appointment.status !== 'pending'" class="form-section-card internal-note-card">
      <div class="form-section-title-row">
        <h2>内部备注</h2>
        <button v-if="!isReadonly" type="button" class="text-link" @click="startNoteEdit">
          {{ noteEditing ? "取消" : internalNote ? "编辑" : "添加" }}
        </button>
      </div>
      <template v-if="noteEditing && !isReadonly">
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

    <section v-if="appointment.plan" class="form-section-card push-card">
      <div class="form-section-title-row">
        <h2>推送通知</h2>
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
        <button v-if="!isReadonly" type="button" class="btn btn--primary btn--block" @click="copySms">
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
        <button v-if="!isReadonly" type="button" class="btn btn--primary btn--block" @click="copyEmail">
          <AppIcon name="mail" :size="16" />
          {{ hasCopied("email") ? "再次复制邮件内容" : "复制邮件内容" }}
        </button>
      </template>
      <p class="detail-note">平台不直接调用短信/邮件网关。复制即视为已完成推送，方案再次更新后需重新复制。</p>
    </section>

    <section v-if="appointment.status !== 'pending'" class="form-section-card">
      <div class="form-section-title-row">
        <h2>项目记录</h2>
        <span>按操作时间倒序</span>
      </div>
      <div class="timeline">
        <div
          v-for="(item, index) in appointment.history"
          :key="`${item.at}-${index}`"
          class="timeline__item"
          :class="{ 'is-done': index > 0 }"
        >
          <span class="timeline__dot">
            <AppIcon :name="index === 0 ? 'clock' : 'check'" :size="10" />
          </span>
          <div>
            <strong>{{ item.action }}</strong>
            <small>{{ item.detail }} · {{ item.actor }} · {{ formatDateTime(item.at) }}</small>
          </div>
        </div>
      </div>
    </section>

    <button
      v-if="appointment.status === 'confirmed' && !isReadonly"
      type="button"
      class="btn btn--ghost btn--block section-gutter"
      @click="complete"
    >
      标记活动完成
    </button>
        </div>
      </div>
      <div class="sheet__footer">
        <button type="button" class="btn btn--ghost" @click="closeDetail">关闭</button>
        <template v-if="!isReadonly">
        <button
          v-if="appointment.status === 'pending'"
          type="button"
          class="btn btn--primary"
          @click="accept"
        >
          确认接单
        </button>
        <template v-else>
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
                ? "更新并重新确认"
                : "发送机构确认"
            }}
            <AppIcon name="send" :size="15" />
          </button>
        </template>
        </template>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { APPOINTMENT_STATUS } from "@/constants";
import {
  formatFileSize,
  getAttachment,
  openAttachment,
  putAttachment,
  removeAttachment
} from "@/services/attachments";
import { useBookingStore } from "@/stores/booking";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { useSheetDrag } from "@/composables/useSheetDrag";
import { copyText } from "@/utils/clipboard";
import { formatDateZh, formatDateTime } from "@/utils/date";
import AppIcon from "@/components/AppIcon.vue";
import AppSelect from "@/components/AppSelect.vue";

const route = useRoute();
const router = useRouter();
const booking = useBookingStore();
const session = useSessionStore();
const isReadonly = computed(() => !session.canEditAdmin);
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
const addressText = computed(() => {
  const item = appointment.value;
  if (!item) return "";
  return [item.province, item.city, item.venueName, item.address]
    .filter(Boolean)
    .join(" · ");
});
const internalNote = computed(() => appointment.value?.internalNote || "");
const templates = computed(() =>
  booking.availableTemplates(appointment.value?.hospitalId)
);
const templateOptions = computed(() =>
  templates.value.map((item) => ({ value: item.id, label: item.name }))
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

function closeDetail() {
  if (window.history.state?.back) router.back();
  else router.replace("/admin/appointments");
}
const sheetTouch = useSheetDrag(closeDetail);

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

function applyTemplate(id) {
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
