<template>
  <div v-if="demand" class="screen admin-demand-detail">
    <PageHeader
      title="提需详情"
      :eyebrow="demand.code"
      :subtitle="demand.orgName"
      fallback="/admin/demands"
    >
      <template #actions>
        <span class="status-pill" :class="status.cls">{{ status.label }}</span>
      </template>
    </PageHeader>
    <section class="admin-project-head section-gutter">
      <span class="admin-project-head__service">{{ demand.serviceType }}</span>
      <h1>{{ demand.topic }}</h1>
      <div class="admin-project-head__org">
        <span>{{ demand.contactName.slice(-2) }}</span>
        <div>
          <strong>{{ demand.orgName }}</strong>
          <p>{{ demand.contactName }} · {{ demand.contactPhone }}</p>
        </div>
        <a :href="`tel:${demand.contactPhone}`" class="owner-call">
          <AppIcon name="phone" :size="18" /> 拨打
        </a>
      </div>
      <div class="admin-project-head__meta">
        <span><AppIcon name="hospital" :size="14" /><strong>{{ demand.targetHospitalName }}</strong></span>
        <span>{{ demand.city }}</span>
        <span>{{ demand.estimatedPeople }} 人</span>
      </div>
    </section>
    <div v-if="isReadonly" class="readonly-note section-gutter">
      <AppIcon name="shield" :size="14" />
      只读查看：可浏览需求与协调结果，请联系记录、资源匹配及关闭操作均不可修改。
    </div>
    <section
      v-if="demand.status === 'cancelled'"
      class="demand-matched-card demand-cancelled-card section-gutter"
    >
      <div class="demand-matched-card__head">
        <span><AppIcon name="close" :size="22" /></span>
        <div>
          <strong>提需已取消</strong>
          <p v-if="demand.convertedAppointmentId">
            该提需已取消，历史正式预约仍保留，可在下方查看对应预约。
          </p>
          <p v-else>机构已取消本次提需，院方无需继续联系或匹配。</p>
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
    <section class="detail-card section-gutter">
      <div class="detail-card__title"><span><AppIcon name="briefcase" :size="18" /> 需求内容</span></div>
      <dl class="summary-list">
        <div><dt>目标机构</dt><dd class="is-strong">{{ demand.targetHospitalName }}</dd></div>
        <div><dt>服务类型</dt><dd>{{ demand.serviceType }}</dd></div>
        <div><dt>属地</dt><dd>{{ demand.province }} {{ demand.city }}</dd></div>
        <div><dt>参与人群</dt><dd>{{ demand.participants }}</dd></div>
        <div><dt>预计人数</dt><dd>{{ demand.estimatedPeople }} 人</dd></div>
        <div><dt>意向时间</dt><dd>{{ demand.preferredDate ? formatDateZh(demand.preferredDate) : demand.preferredMonth ? `${demand.preferredMonth}月` : "电话沟通" }}</dd></div>
        <div v-if="demand.note"><dt>补充说明</dt><dd class="is-pre">{{ demand.note }}</dd></div>
      </dl>
    </section>
    <section class="detail-card section-gutter contact-note-card">
      <div class="detail-card__title is-row">
        <span><AppIcon name="phone" :size="18" /> 联系记录</span>
        <button v-if="demand.status === 'pending' && !isReadonly" type="button" class="text-link" @click="contactOpen = true">
          标记已联系
        </button>
      </div>
      <p v-if="demand.contactNote" class="internal-note-display">{{ demand.contactNote }}</p>
      <div v-else class="inline-empty small">
        请先电话沟通需求。标记已联系后才能匹配专家与日期。
      </div>
    </section>
    <section v-if="['contacted', 'matched'].includes(demand.status)" class="detail-card section-gutter">
      <div class="detail-card__title is-row">
        <span><AppIcon name="users" :size="18" /> 资源匹配</span>
        <small>{{ demand.status === "matched" ? "等待机构生成预约" : "填写协调结果" }}</small>
      </div>
      <div v-if="demand.matched" class="matched-result-admin">
        <div><small>匹配专家</small><strong>{{ demand.matched.doctorName }}</strong></div>
        <div><small>协调日期</small><strong>{{ formatDateZh(demand.matched.date) }}</strong></div>
        <div><small>履约医院</small><strong>{{ demand.matched.hospitalName }}</strong></div>
        <div v-if="demand.matched.note"><small>协调说明</small><p>{{ demand.matched.note }}</p></div>
        <div class="matched-waiting-note">
          已发送机构查看，机构需基于该结果确认生成正式预约；不会自动下单。
        </div>
      </div>
      <form v-else-if="!isReadonly" class="match-form" @submit.prevent="matchDemand">
        <label v-if="demand.targetType === 'group'" class="form-field">
          <span>匹配履约医院 <em>*</em></span>
          <AppSelect
            v-model="matchDraft.hospitalId"
            :options="hospitalOptions"
            placeholder="请选择医院"
            title="选择匹配履约医院"
            @change="onHospitalChange"
          />
        </label>
        <ExpertSelect
          v-model="matchDraft.doctorId"
          :experts="doctorOptions"
          :groups="doctorGroups"
          label="匹配专家"
          required
          placeholder="搜索并选择匹配专家"
        />
        <label class="form-field">
          <span>协调日期 <em>*</em></span>
          <input v-model="matchDraft.date" type="date" :min="today" />
          <small>提需匹配日期由院方线下协调，不受公开号源剩余数量限制。</small>
        </label>
        <label class="form-field">
          <span>协调说明</span>
          <textarea v-model.trim="matchDraft.note" rows="3" placeholder="补充专家确认情况、场地或时间说明"></textarea>
        </label>
        <button type="submit" class="btn btn--primary btn--block">
          保存匹配结果并通知机构
        </button>
      </form>
      <div v-else class="inline-empty small">
        当前为只读账号，院方尚未填写资源匹配结果。
      </div>
    </section>
    <section v-if="demand.convertedAppointmentId" class="matched-done-card section-gutter">
      <AppIcon name="checkCircle" :size="23" />
      <div>
        <strong>
          {{ demand.status === "cancelled" ? "历史正式预约仍保留" : "机构已生成正式预约" }}
        </strong>
        <p>
          {{
            demand.status === "cancelled"
              ? "机构取消的是提需档案，已生成的正式预约不受影响。"
              : "项目已进入预约工作台，可继续接单并完善方案。"
          }}
        </p>
      </div>
      <RouterLink :to="`/admin/appointments/${demand.convertedAppointmentId}`" class="text-link">查看预约</RouterLink>
    </section>
    <div v-if="!isReadonly && !['converted', 'closed', 'cancelled'].includes(demand.status)" class="detail-actions section-gutter">
      <button type="button" class="btn btn--ghost btn--block" @click="closeDemand">
        关闭该需求
      </button>
    </div>

    <BottomSheet v-model="contactOpen" title="标记已联系" eyebrow="填写本次沟通记录">
      <label class="form-field">
        <span>联系记录 <em>*</em></span>
        <textarea v-model.trim="contactNote" rows="4" placeholder="如：已电话沟通，客户希望主任级专家，时间可调整至 12 月中旬"></textarea>
      </label>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="contactOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="markContacted">确认已联系</button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { formatDateZh, formatDateTime, isoDate } from "@/utils/date";
import { demandCancelledByText, demandStatusMeta } from "@/utils/demand";
import { supportsService } from "@/utils/coverage";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import BottomSheet from "@/components/BottomSheet.vue";
import ExpertSelect from "@/components/ExpertSelect.vue";
import AppSelect from "@/components/AppSelect.vue";

const route = useRoute();
const router = useRouter();
const booking = useBookingStore();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const isReadonly = computed(() => !session.canEditAdmin);
const hospitalOptions = computed(() =>
  catalog.activeHospitals.map((hospital) => ({
    value: hospital.id,
    label: hospital.name
  }))
);
const contactOpen = ref(false);
const contactNote = ref("");
const demand = computed(() => booking.demandById(String(route.params.id)));
const status = computed(() => {
  return demandStatusMeta(demand.value);
});
const cancelledByText = computed(() => demandCancelledByText(demand.value));
const today = isoDate(new Date());
const matchDraft = reactive({
  hospitalId: demand.value?.targetHospitalId || "",
  doctorId: "",
  date: "",
  note: ""
});
const hospitalExperts = computed(() => {
  const hospitalId =
    demand.value?.targetType === "group"
      ? matchDraft.hospitalId
      : demand.value?.targetHospitalId;
  return catalog.publishedExperts
    .filter((expert) => expert.hospitalId === hospitalId)
    .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
});
const doctorGroups = computed(() => {
  const matched = [];
  const unmatched = [];
  hospitalExperts.value.forEach((expert) => {
    if (supportsService(expert, demand.value?.serviceType)) matched.push(expert);
    else unmatched.push(expert);
  });
  return [
    {
      key: "matched",
      label: "可匹配医生",
      description: "符合当前目标医院和服务类型要求，优先选择。",
      experts: matched
    },
    {
      key: "unmatched",
      label: "不匹配医生",
      description:
        "以下为不匹配医生，可结合实际线下沟通情况选择安排医生履约。",
      experts: unmatched
    }
  ].filter((group) => group.experts.length);
});
const doctorOptions = computed(() =>
  doctorGroups.value.flatMap((group) => group.experts)
);

async function markContacted() {
  if (!contactNote.value.trim()) {
    ui.error("请填写联系记录。");
    return;
  }
  const result = await booking.contactDemand(demand.value.id, contactNote.value);
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  contactOpen.value = false;
  ui.success("已标记联系");
}

function onHospitalChange() {
  matchDraft.doctorId = "";
}

async function matchDemand() {
  if (demand.value.status === "pending") {
    ui.toast("请先标记已联系，再匹配资源");
    return;
  }
  if (demand.value.targetType === "group" && !matchDraft.hospitalId) {
    ui.error("请选择履约医院。");
    return;
  }
  const doctor = catalog.expertById(matchDraft.doctorId);
  const hospital = catalog.hospitalById(
    demand.value.targetType === "group"
      ? matchDraft.hospitalId
      : demand.value.targetHospitalId
  );
  if (!doctor || !hospital) {
    ui.error("请选择医院与专家。");
    return;
  }
  if (!matchDraft.date) {
    ui.error("请选择协调日期。");
    return;
  }
  const result = await booking.matchDemand(demand.value.id, {
    hospitalId: hospital.id,
    hospitalName: hospital.name,
    doctorId: doctor.id,
    doctorName: doctor.name,
    tier: doctor.tier,
    date: matchDraft.date,
    note: matchDraft.note
  });
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  ui.success("匹配结果已保存并通知机构");
}

async function closeDemand() {
  const ok = await ui.confirm({
    title: "关闭需求",
    message: "关闭后机构将无法基于该需求生成预约。",
    confirmText: "确认关闭",
    danger: true
  });
  if (!ok) return;
  const result = await booking.closeDemand(
    demand.value.id,
    demand.value.contactNote
  );
  if (!result.ok) ui.error(result.message);
  else ui.success("需求已关闭");
}
</script>
