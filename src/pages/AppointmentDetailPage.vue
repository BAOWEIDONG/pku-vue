<template>
  <div v-if="appointment" class="screen appointment-detail-screen">
    <PageHeader
      title="预约详情"
      :eyebrow="appointment.code"
      :subtitle="appointment.hospitalName"
      fallback="/appointments"
    >
      <template #actions>
        <span class="status-pill" :class="status.cls">{{ status.label }}</span>
      </template>
    </PageHeader>

    <div v-if="appointment.status === 'review'" class="action-banner section-gutter is-review">
      <span><AppIcon name="info" :size="20" /></span>
      <div>
        <strong>方案已更新，等待您确认</strong>
        <p>请核对活动时间、流程、地点与项目组成员。</p>
      </div>
    </div>
    <div v-else-if="appointment.status === 'revision'" class="action-banner section-gutter is-revision">
      <span><AppIcon name="clock" :size="20" /></span>
      <div>
        <strong>修改申请已提交</strong>
        <p>医院运营更新方案后会再次通知您确认。</p>
      </div>
    </div>

    <section class="appointment-hero section-gutter">
      <div class="appointment-hero__head">
        <span>{{ appointment.serviceType }}</span>
        <em>{{ formatDateZh(appointment.date) }}</em>
      </div>
      <h1>{{ appointment.activityTheme }}</h1>
      <div class="appointment-hero__hospital">
        <AppIcon name="hospital" :size="17" />
        <strong>{{ appointment.hospitalName }}</strong>
      </div>
      <div class="appointment-hero__expert">
        <img :src="assetUrl(expert?.photoCard || expert?.avatar)" alt="" />
        <div>
          <span class="tier-tag" :class="`tier-tag--${appointment.tier}`">
            {{ tierMeta(appointment.tier).short }}
          </span>
          <strong>{{ appointment.doctorName }}</strong>
          <small>{{ expert?.deptTitle || expert?.dept }}</small>
        </div>
        <RouterLink :to="`/experts/${appointment.doctorId}`" class="text-link">
          专家详情
        </RouterLink>
      </div>
    </section>

    <section class="detail-card section-gutter">
      <div class="detail-card__title is-row">
        <span><AppIcon name="user" :size="18" /> 项目对接人</span>
        <small>{{ appointment.projectOwner ? "已接单" : "接到订单后自动分配" }}</small>
      </div>
      <div v-if="appointment.projectOwner" class="owner-card">
        <span>{{ appointment.projectOwner.name?.slice(-2) }}</span>
        <div>
          <strong>{{ appointment.projectOwner.name }}</strong>
          <p>医院项目负责人</p>
        </div>
        <a
          class="owner-call"
          :href="`tel:${appointment.projectOwner.phone}`"
          aria-label="拨打电话"
        >
          <AppIcon name="phone" :size="18" />
          拨打
        </a>
      </div>
      <div v-else class="inline-empty">
        当前仍在等待医院运营接单。接单后才会显示具体项目对接人，不会在下单时直接派给个人。
      </div>
    </section>

    <section class="detail-card section-gutter">
      <div class="detail-card__title is-row">
        <span><AppIcon name="location" :size="18" /> 活动地点</span>
        <button
          v-if="canEditAddress"
          type="button"
          class="text-link"
          @click="openAddress"
        >
          更新地址
        </button>
      </div>
      <div class="location-detail">
        <strong>{{ appointment.province }} {{ appointment.city }}</strong>
        <p v-if="appointment.venueName" class="location-venue">
          {{ appointment.venueName }}
        </p>
        <p>{{ appointment.address || "活动地址待确认" }}</p>
      </div>
      <p class="detail-note">
        场地可能在接单后才最终确定。您可以随时更新地址；已确认方案在地址变更后需要院方重新确认。
      </p>
    </section>

    <section class="detail-card section-gutter">
      <div class="detail-card__title">
        <span><AppIcon name="file" :size="18" /> 活动方案</span>
      </div>
      <template v-if="appointment.plan">
        <dl class="summary-list plan-summary">
          <div><dt>活动主题</dt><dd>{{ appointment.plan.activityTheme }}</dd></div>
          <div><dt>活动时间</dt><dd>{{ appointment.plan.time }}</dd></div>
          <div><dt>场地名称</dt><dd>{{ appointment.venueName || appointment.plan.location || "待确认" }}</dd></div>
          <div><dt>详细地址</dt><dd>{{ appointment.plan.address || appointment.address }}</dd></div>
          <div><dt>课题大纲</dt><dd class="is-pre">{{ appointment.plan.outline }}</dd></div>
          <div><dt>活动流程</dt><dd class="is-pre">{{ appointment.plan.agenda }}</dd></div>
          <div><dt>项目组成员</dt><dd class="is-pre">{{ appointment.plan.team }}</dd></div>
          <div v-if="appointment.plan.notes"><dt>院方说明</dt><dd class="is-pre">{{ appointment.plan.notes }}</dd></div>
        </dl>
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
              <small>{{ formatFileSize(file.size) }} · {{ /\.pdf$/i.test(file.name) ? "在线查看" : "下载后查看" }}</small>
            </div>
            <AppIcon name="download" :size="17" />
          </button>
        </div>
        <p class="plan-updated">方案更新时间：{{ formatDateTime(appointment.plan.updatedAt) }}</p>
      </template>
      <div v-else class="inline-empty">
        院方接单后会在此完善活动主题、时间、地点、课题大纲与项目组成员，并发送给您确认。
      </div>
    </section>

    <section class="detail-card section-gutter">
      <div class="detail-card__title">
        <span><AppIcon name="info" :size="18" /> 预约信息</span>
      </div>
      <dl class="summary-list">
        <div><dt>服务类型</dt><dd>{{ appointment.serviceType }}</dd></div>
        <div><dt>参与人群</dt><dd>{{ appointment.participants }}</dd></div>
        <div><dt>预计人数</dt><dd>{{ appointment.estimatedPeople }} 人</dd></div>
        <div v-if="appointment.topicTitle"><dt>时令课题</dt><dd>{{ appointment.topicTitle }}</dd></div>
        <div>
          <dt>机构联系人</dt>
          <dd>{{ appointment.contactName }} · <a class="tel-link" :href="`tel:${appointment.contactPhone}`">{{ appointment.contactPhone }}</a></dd>
        </div>
        <div v-if="appointment.clientNote"><dt>补充说明</dt><dd class="is-pre">{{ appointment.clientNote }}</dd></div>
      </dl>
    </section>

    <section class="detail-card section-gutter">
      <div class="detail-card__title">
        <span><AppIcon name="history" :size="18" /> 项目记录</span>
      </div>
      <div class="timeline">
        <div v-for="(item, index) in appointment.history" :key="`${item.at}-${index}`">
          <i></i>
          <span>
            <strong>{{ item.action }}</strong>
            <p>{{ item.detail }}</p>
            <small>{{ item.actor }} · {{ formatDateTime(item.at) }}</small>
          </span>
        </div>
      </div>
    </section>

    <div class="detail-actions section-gutter">
      <template v-if="appointment.status === 'review'">
        <button type="button" class="btn btn--ghost" @click="revisionOpen = true">
          申请修改
        </button>
        <button type="button" class="btn btn--primary" @click="confirmPlan">
          确认方案
        </button>
      </template>
      <template v-else-if="appointment.status === 'confirmed'">
        <button type="button" class="btn btn--ghost" @click="revisionOpen = true">
          申请修改
        </button>
        <button type="button" class="btn btn--danger-soft" @click="cancelOpen = true">
          取消预约
        </button>
      </template>
      <template v-else-if="['pending', 'planning', 'revision'].includes(appointment.status)">
        <button type="button" class="btn btn--danger-soft btn--block" @click="openCancel">
          取消预约
        </button>
      </template>
      <p v-if="cancelRuleHint" class="cancel-rule">{{ cancelRuleHint }}</p>
    </div>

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
import { useCatalogStore } from "@/stores/catalog";
import { useUiStore } from "@/stores/ui";
import { assetUrl } from "@/utils/assets";
import {
  daysBetween,
  formatDateZh,
  formatDateTime,
  startOfDay
} from "@/utils/date";
import { tierMeta } from "@/utils/coverage";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import BottomSheet from "@/components/BottomSheet.vue";

const route = useRoute();
const router = useRouter();
const booking = useBookingStore();
const catalog = useCatalogStore();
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
const expert = computed(() =>
  appointment.value ? catalog.expertById(appointment.value.doctorId) : null
);
const status = computed(
  () =>
    APPOINTMENT_STATUS[appointment.value?.status] ||
    APPOINTMENT_STATUS.pending
);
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
