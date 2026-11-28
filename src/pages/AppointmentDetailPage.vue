<template>
  <div v-if="appointment" class="screen appointment-detail-screen">
    <div class="sheet-backdrop" @click="closeDetail"></div>
    <section
      class="sheet record-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="预约详情"
      @touchstart.passive="sheetTouch.onTouchStart"
      @touchmove="sheetTouch.onTouchMove"
      @touchend="sheetTouch.onTouchEnd"
    >
      <div class="sheet__grabber"></div>
      <div class="sheet__bar">
        <div>
          <h2>预约详情</h2>
          <p>{{ appointment.code || appointment.id }}</p>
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

          <div v-if="appointment.status === 'cancelled'" class="cancel-banner">
            <AppIcon name="alert" :size="15" /> 该预约已取消
          </div>
          <div v-else class="timeline">
            <div
              v-for="(step, index) in timelineSteps"
              :key="step.title"
              class="timeline__item"
              :class="{
                'is-done': index + 1 < timelineRank,
                'is-current': index + 1 === timelineRank
              }"
            >
              <span class="timeline__dot">
                <AppIcon v-if="index + 1 < timelineRank" name="check" :size="10" />
                <template v-else>{{ index + 1 }}</template>
              </span>
              <div>
                <strong>{{ step.title }}</strong>
                <small>{{ step.desc }}</small>
              </div>
            </div>
          </div>

          <section class="info-card">
            <div class="info-row">
              <span>预约编号</span>
              <strong>{{ appointment.code || appointment.id }}</strong>
            </div>
            <div class="info-row">
              <span>机构</span>
              <strong>{{ appointment.orgName }}</strong>
            </div>
            <div class="info-row">
              <span>联系人</span>
              <strong>
                {{ appointment.contactName }} ·
                <a class="tel-link" :href="`tel:${appointment.contactPhone}`">
                  {{ appointment.contactPhone }}
                </a>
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
            <button
              v-if="canEditAddress"
              class="location-edit-link"
              type="button"
              @click="openAddress"
            >
              <AppIcon name="edit" :size="12" /> 修改活动地点
            </button>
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
                {{ appointment.projectOwner.name }} ·
                <a class="tel-link" :href="`tel:${appointment.projectOwner.phone}`">
                  {{ appointment.projectOwner.phone }}
                </a>
              </strong>
              <strong v-else class="is-muted">等待院方接单后显示</strong>
            </div>
            <div v-if="appointment.clientNote" class="info-row info-row--block">
              <span>活动备注</span>
              <strong>{{ appointment.clientNote }}</strong>
            </div>
          </section>

          <section v-if="appointment.plan" class="plan-card">
            <div class="plan-card__head">
              <h3><AppIcon name="clipboard" :size="15" /> 院方活动方案</h3>
              <span>{{ formatDateTime(appointment.plan.updatedAt) }} 更新</span>
            </div>
            <div class="plan-row">
              <span>活动主题</span>
              <strong>{{ appointment.plan.activityTheme || appointment.activityTheme }}</strong>
            </div>
            <div class="plan-row">
              <span>出讲专家</span>
              <strong>{{ appointment.doctorName }}</strong>
            </div>
            <div class="plan-row">
              <span>服务类型</span>
              <strong>{{ appointment.serviceType }}</strong>
            </div>
            <div class="plan-row">
              <span>活动时间</span>
              <strong>{{ formatDateZh(appointment.date) }} · {{ appointment.plan.time || "全天" }}</strong>
            </div>
            <div class="plan-row">
              <span>活动地点</span>
              <strong>{{ addressText }}</strong>
            </div>
            <div v-if="appointment.plan.outline" class="plan-block">
              <span>课题大纲</span>
              <p>{{ appointment.plan.outline }}</p>
            </div>
            <div v-if="appointment.plan.agenda" class="plan-block">
              <span>活动流程</span>
              <p>{{ appointment.plan.agenda }}</p>
            </div>
            <div v-if="appointment.plan.team" class="plan-block">
              <span>项目组成员</span>
              <p>{{ appointment.plan.team }}</p>
            </div>
            <div v-if="appointment.plan.notes" class="plan-block">
              <span>院方说明</span>
              <p>{{ appointment.plan.notes }}</p>
            </div>
            <div v-if="appointment.plan.attachments?.length" class="attachment-list">
              <button
                v-for="file in appointment.plan.attachments"
                :key="file.key"
                type="button"
                class="attachment-item"
                @click="openFile(file)"
              >
                <span><AppIcon name="file" :size="19" /></span>
                <div>
                  <strong>{{ file.name }}</strong>
                  <small>
                    {{ formatFileSize(file.size) }} ·
                    {{ /\.pdf$/i.test(file.name) ? "在线查看" : "下载后查看" }}
                  </small>
                </div>
                <AppIcon name="download" :size="17" />
              </button>
            </div>
          </section>
          <section v-else class="plan-card plan-card--empty">
            <h3><AppIcon name="clipboard" :size="15" /> 活动方案</h3>
            <p>
              {{ appointment.projectOwner
                ? "院方已接单，正在填写活动主题、时间、地点、课题大纲与项目组成员。"
                : "院方接单后，将在这里填写完整活动方案并提交给机构确认。" }}
            </p>
          </section>

          <template v-if="appointment.status === 'review'">
            <div class="review-actions">
              <button type="button" class="btn btn--ghost" @click="revisionOpen = true">
                提出修改
              </button>
              <button type="button" class="btn btn--primary" @click="confirmPlan">
                确认最终预约
              </button>
            </div>
          </template>
          <template v-else-if="appointment.status === 'confirmed'">
            <div class="confirmed-banner">
              <AppIcon name="checkCircle" :size="18" />
              <div>
                <strong>预约已确认</strong>
                <p>院方将按最终方案执行，如需协调请联系项目对接人。</p>
              </div>
            </div>
            <div class="appointment-change-policy">
              <span>
                <AppIcon name="shield" :size="13" />
                剩余 {{ Math.max(0, daysLeft) }} 天 · 取消需提前
                {{ tierMeta(appointment.tier).cancelDays }} 天
              </span>
              <div>
                <button type="button" class="btn btn--ghost btn--sm" @click="revisionOpen = true">
                  申请修改
                </button>
                <button type="button" class="btn btn--danger-soft btn--sm" @click="openCancel">
                  取消预约
                </button>
              </div>
            </div>
          </template>
          <template v-else-if="['pending', 'planning', 'revision'].includes(appointment.status)">
            <p v-if="cancelRuleHint" class="policy-lock-note">
              <AppIcon name="clock" :size="12" /> {{ cancelRuleHint }}
            </p>
            <button
              class="text-link text-link--danger record-cancel"
              type="button"
              @click="openCancel"
            >
              取消本次预约
            </button>
          </template>
        </div>
      </div>
      <div class="sheet__footer">
        <a
          v-if="appointment.projectOwner"
          class="btn btn--ghost"
          :href="`tel:${appointment.projectOwner.phone}`"
        >
          <AppIcon name="phone" :size="15" /> 联系项目对接人
        </a>
        <button v-else class="btn btn--ghost" type="button" @click="closeDetail">
          返回
        </button>
        <button class="btn btn--primary" type="button" @click="closeDetail">关闭</button>
      </div>
    </section>

    <BottomSheet v-model="revisionOpen" title="申请修改方案" eyebrow="院方将收到修改需求">
      <label class="form-field">
        <span>需要修改的内容 <em>*</em></span>
        <textarea
          v-model.trim="revisionNote"
          rows="5"
          placeholder="请说明时间、流程、地址或项目组成员等需要调整的内容"
        ></textarea>
      </label>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="revisionOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="submitRevision">提交修改</button>
      </template>
    </BottomSheet>

    <BottomSheet v-model="cancelOpen" title="取消预约" eyebrow="请确认取消规则">
      <div class="cancel-window-card">
        <strong>{{ tierMeta(appointment.tier).short }}医生取消规则</strong>
        <p>需至少提前 {{ tierMeta(appointment.tier).cancelDays }} 天取消，当前距活动 {{ daysLeft }} 天。</p>
      </div>
      <label class="form-field">
        <span>取消原因 <em>*</em></span>
        <textarea v-model.trim="cancelReason" rows="4" placeholder="请填写取消原因"></textarea>
      </label>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="cancelOpen = false">暂不取消</button>
        <button type="button" class="btn btn--danger" @click="submitCancel">确认取消</button>
      </template>
    </BottomSheet>

    <BottomSheet v-model="addressOpen" title="更新活动地址" eyebrow="机构填写场地信息">
      <div class="form-grid-2">
        <label class="form-field">
          <span>省份</span>
          <span class="form-select">
            <select v-model="addressDraft.province" @change="onProvinceChange">
              <option v-for="item in provinces" :key="item" :value="item">{{ item }}</option>
            </select>
            <AppIcon name="chevronDown" :size="14" />
          </span>
        </label>
        <label class="form-field">
          <span>城市</span>
          <span class="form-select">
            <select v-model="addressDraft.city">
              <option v-for="item in cities" :key="item" :value="item">{{ item }}</option>
            </select>
            <AppIcon name="chevronDown" :size="14" />
          </span>
        </label>
      </div>
      <label class="form-field">
        <span>场地名称</span>
        <input
          v-model.trim="addressDraft.venueName"
          placeholder="如：企业总部报告厅"
        />
      </label>
      <label class="form-field">
        <span>详细地址 <em>*</em></span>
        <textarea v-model.trim="addressDraft.address" rows="4" placeholder="请输入详细地址"></textarea>
      </label>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="addressOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="saveAddress">保存地址</button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { APPOINTMENT_STATUS } from "@/constants";
import { getChinaCities } from "@/data/bootstrap";
import { openAttachment } from "@/services/attachments";
import { formatFileSize } from "@/services/attachments";
import { useBookingStore } from "@/stores/booking";
import { useUiStore } from "@/stores/ui";
import { useSheetDrag } from "@/composables/useSheetDrag";
import {
  daysBetween,
  formatDateZh,
  formatDateTime,
  startOfDay
} from "@/utils/date";
import { tierMeta } from "@/utils/coverage";
import AppIcon from "@/components/AppIcon.vue";
import BottomSheet from "@/components/BottomSheet.vue";

const route = useRoute();
const router = useRouter();
const booking = useBookingStore();
const ui = useUiStore();
const revisionOpen = ref(false);
const cancelOpen = ref(false);
const addressOpen = ref(false);
const revisionNote = ref("");
const cancelReason = ref("");
const cityData = getChinaCities();
const provinces = Object.keys(cityData);
const appointment = computed(() =>
  booking.appointmentById(String(route.params.id))
);
const status = computed(
  () =>
    APPOINTMENT_STATUS[appointment.value?.status] ||
    APPOINTMENT_STATUS.pending
);
const timelineRank = computed(
  () =>
    ({
      pending: 1,
      planning: 3,
      review: 4,
      revision: 4,
      confirmed: 5,
      completed: 6,
      cancelled: 0
    })[appointment.value?.status] || 1
);
const timelineSteps = computed(() => {
  const item = appointment.value;
  if (!item) return [];
  return [
    { title: "提交预约", desc: "已提交活动需求" },
    {
      title: "院方接单",
      desc: item.projectOwner
        ? `${item.projectOwner.name} 已接单`
        : "等待医院运营接单"
    },
    {
      title: "院方方案",
      desc: item.plan ? "院方已填写活动方案" : "等待院方填写"
    },
    {
      title: "机构确认",
      desc: ["confirmed", "completed"].includes(item.status)
        ? "已确认最终预约"
        : "待机构确认"
    },
    {
      title: "活动完成",
      desc: item.status === "completed" ? "活动已归档" : "待活动执行"
    }
  ];
});
const addressText = computed(() => {
  const item = appointment.value;
  if (!item) return "";
  return [
    item.province,
    item.city,
    item.venueName,
    item.address
  ]
    .filter(Boolean)
    .join(" · ");
});
const daysLeft = computed(() =>
  appointment.value
    ? daysBetween(startOfDay(), appointment.value.date)
    : 0
);
const canCancelState = computed(() =>
  appointment.value ? booking.canCancel(appointment.value) : { ok: false }
);
const cancelRuleHint = computed(() => {
  if (!appointment.value) return "";
  const meta = tierMeta(appointment.value.tier);
  return `${meta.short}医生：需提前 ${meta.cancelDays} 天取消；当前距活动 ${Math.max(
    0,
    daysLeft.value
  )} 天。`;
});
const canEditAddress = computed(
  () =>
    appointment.value &&
    !["completed", "cancelled"].includes(appointment.value.status)
);
const addressDraft = reactive({
  province: "",
  city: "",
  venueName: "",
  address: ""
});
const cities = computed(() => cityData[addressDraft.province] || []);

function closeDetail() {
  if (window.history.state?.back) router.back();
  else router.replace("/appointments");
}
const sheetTouch = useSheetDrag(closeDetail);

function openAddress() {
  addressDraft.province = appointment.value.province;
  addressDraft.city = appointment.value.city;
  addressDraft.venueName = appointment.value.venueName || "";
  addressDraft.address = appointment.value.address;
  addressOpen.value = true;
}

function onProvinceChange() {
  addressDraft.city = cities.value[0] || "";
}

async function saveAddress() {
  const result = await booking.updateAppointmentAddress(
    appointment.value.id,
    addressDraft
  );
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  addressOpen.value = false;
  ui.success(result.message);
}

async function confirmPlan() {
  const ok = await ui.confirm({
    title: "确认活动方案",
    message:
      "确认后预约将进入已确认状态。如后续需要调整，仍可按取消规则申请修改或取消。",
    confirmText: "确认无误"
  });
  if (!ok) return;
  const result = await booking.confirmPlan(appointment.value.id);
  if (!result.ok) ui.error(result.message);
  else ui.success("方案已确认");
}

async function submitRevision() {
  const result = await booking.requestRevision(
    appointment.value.id,
    revisionNote.value
  );
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  revisionOpen.value = false;
  revisionNote.value = "";
  ui.success("修改申请已提交");
}

function openCancel() {
  if (!canCancelState.value.ok) {
    ui.toast(canCancelState.value.message);
    return;
  }
  cancelOpen.value = true;
}

async function submitCancel() {
  const result = await booking.cancelAppointment(
    appointment.value.id,
    cancelReason.value
  );
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  cancelOpen.value = false;
  ui.success("预约已取消");
}

async function openFile(file) {
  try {
    await openAttachment(file);
    if (!/\.pdf$/i.test(file.name)) {
      ui.success("文件已下载，请使用 WPS 或 PowerPoint 打开。");
    }
  } catch (error) {
    ui.error(error.message);
  }
}
</script>
