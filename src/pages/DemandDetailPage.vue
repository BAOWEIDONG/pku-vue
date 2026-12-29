<template>
  <div v-if="demand" class="screen demand-detail-screen">
    <PageHeader
      title="提需详情"
      :eyebrow="demand.code"
      :subtitle="demand.targetHospitalName"
      fallback="/demands"
    >
      <template #actions>
        <span class="status-pill" :class="status.cls">{{ status.label }}</span>
      </template>
    </PageHeader>
    <section class="demand-hero section-gutter">
      <span>{{ demand.serviceType }}</span>
      <h1>{{ demand.topic }}</h1>
      <p>{{ demand.city }} · {{ demand.participants }} · {{ demand.estimatedPeople }} 人</p>
    </section>
    <section
      v-if="demand.status === 'cancelled'"
      class="demand-matched-card demand-cancelled-card section-gutter"
    >
      <div class="demand-matched-card__head">
        <span><AppIcon name="close" :size="22" /></span>
        <div>
          <strong>提需已取消</strong>
          <p v-if="demand.convertedAppointmentId">
            该提需曾生成正式预约，取消提需不会自动取消正式预约；如需取消活动，请前往“我的预约”处理。
          </p>
          <p v-else>院方将不再跟进本次提需，如需新的专家安排可重新发起。</p>
        </div>
      </div>
      <dl class="demand-cancellation-detail">
        <div>
          <dt>取消原因</dt>
          <dd>{{ demand.cancelReason || "未填写" }}</dd>
        </div>
        <div v-if="demand.cancelledAt">
          <dt>取消时间</dt>
          <dd>{{ formatDateTime(demand.cancelledAt) }}</dd>
        </div>
        <div v-if="cancelledByText">
          <dt>取消人</dt>
          <dd>{{ cancelledByText }}</dd>
        </div>
      </dl>
    </section>
    <section v-if="demand.status === 'matched'" class="demand-matched-card section-gutter">
      <div class="demand-matched-card__head">
        <span><AppIcon name="checkCircle" :size="22" /></span>
        <div>
          <strong>院方已完成资源匹配</strong>
          <p>请基于以下协调结果生成正式预约，无需重新选择公开号源。</p>
        </div>
      </div>
      <div class="matched-resource">
        <img
          :src="assetUrl(matchedExpert?.photoCard || matchedExpert?.avatar)"
          alt=""
          loading="lazy"
          decoding="async"
        />
        <div>
          <span class="tier-tag" :class="`tier-tag--${demand.matched.tier}`">
            {{ tierMeta(demand.matched.tier).short }}
          </span>
          <strong>{{ demand.matched.doctorName }}</strong>
          <small>{{ matchedExpert?.deptTitle }} · {{ demand.matched.hospitalName }}</small>
          <em>{{ formatDateZh(demand.matched.date) }}</em>
        </div>
      </div>
      <p v-if="demand.matched.note" class="matched-note">{{ demand.matched.note }}</p>
      <button type="button" class="btn btn--primary btn--block" @click="convertOpen = true">
        基于匹配结果生成预约
        <AppIcon name="arrowRight" :size="16" />
      </button>
    </section>
    <section v-else-if="demand.convertedAppointmentId" class="demand-matched-card section-gutter is-done">
      <div class="demand-matched-card__head">
        <span><AppIcon name="checkCircle" :size="22" /></span>
        <div>
          <strong>已生成正式预约</strong>
          <p>请前往预约详情查看看板进度与院方方案。</p>
        </div>
      </div>
      <RouterLink :to="`/appointments/${demand.convertedAppointmentId}`" class="btn btn--primary btn--block">
        查看预约
      </RouterLink>
    </section>
    <section
      v-else-if="demand.status !== 'cancelled'"
      class="demand-process section-gutter"
    >
      <div v-for="(item, index) in process" :key="item.status" :class="{ 'is-active': stepIndex >= index }">
        <span><AppIcon :name="stepIndex > index ? 'check' : item.icon" :size="17" /></span>
        <div><strong>{{ item.label }}</strong><p>{{ item.desc }}</p></div>
      </div>
    </section>
    <section class="detail-card section-gutter">
      <div class="detail-card__title"><span><AppIcon name="briefcase" :size="18" /> 需求信息</span></div>
      <dl class="summary-list">
        <div><dt>目标机构</dt><dd class="is-strong">{{ demand.targetHospitalName }}</dd></div>
        <div><dt>服务类型</dt><dd>{{ demand.serviceType }}</dd></div>
        <div><dt>需求属地</dt><dd>{{ demand.province }} {{ demand.city }}</dd></div>
        <div><dt>参与人群</dt><dd>{{ demand.participants }}</dd></div>
        <div><dt>预计人数</dt><dd>{{ demand.estimatedPeople }} 人</dd></div>
        <div><dt>意向时间</dt><dd>{{ demand.preferredDate ? formatDateZh(demand.preferredDate) : demand.preferredMonth ? `${demand.preferredMonth}月` : "由院方协调" }}</dd></div>
        <div>
          <dt>联系人</dt>
          <dd>{{ demand.contactName }} · <a class="tel-link" :href="`tel:${demand.contactPhone}`">{{ demand.contactPhone }}</a></dd>
        </div>
        <div v-if="demand.note"><dt>补充说明</dt><dd class="is-pre">{{ demand.note }}</dd></div>
        <div v-if="demand.contactNote"><dt>院方联系记录</dt><dd class="is-pre">{{ demand.contactNote }}</dd></div>
        <div v-if="demand.operator"><dt>对接人</dt><dd>{{ demand.operator.name }} · <a class="tel-link" :href="`tel:${demand.operator.phone}`">{{ demand.operator.phone }}</a></dd></div>
      </dl>
    </section>
    <div
      v-if="!['closed', 'cancelled'].includes(demand.status)"
      class="detail-actions section-gutter"
    >
      <button
        type="button"
        class="btn btn--danger-soft btn--block"
        @click="cancelOpen = true"
      >
        取消提需
      </button>
    </div>

    <BottomSheet v-model="convertOpen" title="生成正式预约" eyebrow="基于院方匹配结果">
      <div class="convert-summary">
        <strong>{{ demand.matched?.doctorName }} · {{ formatDateZh(demand.matched?.date) }}</strong>
        <p>{{ demand.topic }}</p>
        <span>该预约由院方协调资源生成，不再重新选择公开号源日期。</span>
      </div>
      <div class="form-grid-2">
        <label class="form-field">
          <span>活动省份</span>
          <input :value="demand.province" disabled />
        </label>
        <label class="form-field">
          <span>活动城市</span>
          <input :value="demand.city" disabled />
        </label>
      </div>
      <label class="form-field">
        <span>场地名称</span>
        <input
          v-model.trim="convertDraft.venueName"
          placeholder="如：企业总部报告厅"
        />
      </label>
      <label class="form-field">
        <span>详细活动地址 <em>*</em></span>
        <textarea v-model.trim="convertDraft.address" rows="3" placeholder="请输入详细地址"></textarea>
      </label>
      <label class="form-field">
        <span>活动主题</span>
        <input v-model.trim="convertDraft.activityTheme" />
      </label>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="convertOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="convert">确认生成</button>
      </template>
    </BottomSheet>

    <BottomSheet v-model="cancelOpen" title="取消提需" eyebrow="请确认本次操作">
      <div v-if="demand.convertedAppointmentId" class="cancel-window-card">
        <strong>仅取消提需，不取消正式预约</strong>
        <p>
          已生成的正式预约会继续保留。如需取消活动预约，请在“我的预约”中按对应取消规则申请。
        </p>
      </div>
      <label class="form-field">
        <span>取消原因</span>
        <textarea
          v-model.trim="cancelReason"
          rows="4"
          placeholder="选填，可说明取消原因或后续安排"
        ></textarea>
      </label>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="cancelOpen = false">暂不取消</button>
        <button type="button" class="btn btn--danger" @click="submitCancel">确认取消</button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useUiStore } from "@/stores/ui";
import { assetUrl } from "@/utils/assets";
import { formatDateZh, formatDateTime } from "@/utils/date";
import { demandCancelledByText, demandStatusMeta } from "@/utils/demand";
import { tierMeta } from "@/utils/coverage";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import BottomSheet from "@/components/BottomSheet.vue";

const route = useRoute();
const router = useRouter();
const booking = useBookingStore();
const catalog = useCatalogStore();
const ui = useUiStore();
const convertOpen = ref(false);
const cancelOpen = ref(false);
const cancelReason = ref("");
const demand = computed(() => booking.demandById(String(route.params.id)));
const status = computed(() => {
  return demandStatusMeta(demand.value);
});
const cancelledByText = computed(() => demandCancelledByText(demand.value));
const matchedExpert = computed(() =>
  demand.value?.matched
    ? catalog.expertById(demand.value.matched.doctorId)
    : null
);
const process = [
  { status: "pending", label: "需求已提交", desc: "等待院方运营联系", icon: "send" },
  { status: "contacted", label: "院方已联系", desc: "电话沟通具体需求", icon: "phone" },
  { status: "matched", label: "资源已匹配", desc: "确认专家与协调日期", icon: "checkCircle" },
  { status: "converted", label: "生成预约", desc: "进入院方接单与方案确认", icon: "calendar" }
];
const stepIndex = computed(() => {
  const order = ["pending", "contacted", "matched", "converted"];
  if (demand.value?.convertedAppointmentId) return 3;
  return Math.max(0, order.indexOf(demand.value?.status));
});
const convertDraft = reactive({
  venueName: "",
  address: "",
  activityTheme: "",
  participants: "",
  estimatedPeople: ""
});

async function convert() {
  const result = await booking.convertDemandToAppointment(demand.value.id, {
    ...convertDraft,
    participants: demand.value.participants,
    estimatedPeople: demand.value.estimatedPeople,
    province: demand.value.province,
    city: demand.value.city,
    activityTheme: convertDraft.activityTheme || demand.value.topic
  });
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  convertOpen.value = false;
  ui.success("正式预约已生成");
  router.replace(`/appointments/${result.appointment.id}`);
}

async function submitCancel() {
  const result = await booking.cancelClientDemand(
    demand.value.id,
    cancelReason.value
  );
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  cancelOpen.value = false;
  cancelReason.value = "";
  ui.success("提需已取消");
}
</script>
