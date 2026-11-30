<template>
  <div class="admin-slots-page slot-content">
    <AdminHospitalScope
      route-name="AdminSlots"
      :include-all="false"
      @change="onHospitalChange"
    />

    <div v-if="!hospitalId" class="empty-state">
      <span class="empty-state__icon"><AppIcon name="building" :size="26" /></span>
      <h3>请选择医院</h3>
      <p>超级管理员需先选择医院，再维护该院专家的可预约号源。</p>
    </div>

    <template v-else>
    <div v-if="!experts.length" class="empty-state">
      <span class="empty-state__icon"><AppIcon name="clock" :size="26" /></span>
      <h3>暂无专家</h3>
      <p>请先在“专家”中新增本院专家。</p>
    </div>
    <template v-else>
      <section class="slot-doctor-rail">
        <div class="slot-doctor-rail__head">
          <h3><AppIcon name="users" :size="15" /> 专家排班</h3>
          <span>{{ experts.length }} 位专家 · 点击快速切换</span>
        </div>
        <div class="slot-doctor-search">
          <AppIcon name="search" :size="14" />
          <input
            v-model.trim="doctorSearch"
            type="search"
            placeholder="搜索专家姓名或科室"
            autocomplete="off"
          />
          <button v-if="doctorSearch" type="button" aria-label="清空" @click="doctorSearch = ''">
            <AppIcon name="x" :size="11" />
          </button>
        </div>
        <div class="slot-doctor-rail__scroller">
          <button
            v-for="doctor in visibleExperts"
            :key="doctor.id"
            type="button"
            class="slot-doctor-chip"
            :class="{ 'is-active': doctor.id === expertId }"
            @click="expertId = doctor.id"
          >
            <img :src="expertThumbUrl(doctor)" :alt="doctor.name" loading="lazy" />
            <span>
              <strong>{{ doctor.name }}</strong>
              <small>{{ tierTitle(doctor.tier) }} · {{ availableDays(doctor) }} 个可约日</small>
            </span>
            <i>
              <AppIcon :name="doctor.id === expertId ? 'check' : 'chevronRight'" :size="11" />
            </i>
          </button>
          <p v-if="!visibleExperts.length" class="slot-doctor-rail__empty">没有匹配的专家</p>
        </div>
      </section>

      <div v-if="selectedExpert" class="slot-doctor-card">
        <img :src="expertThumbUrl(selectedExpert)" :alt="selectedExpert.name" decoding="async" />
        <div>
          <strong>{{ selectedExpert.name }} · {{ tierTitle(selectedExpert.tier) }}</strong>
          <span>
            <strong class="hospital-name">{{ selectedExpert.hospital }}</strong>
            · {{ selectedExpert.deptTitle }}
          </span>
          <small>
            提前 {{ selectedExpert.leadDays }} 天申请 · 取消提前
            {{ selectedExpert.cancelDays }} 天 · 按整天配置，不区分时段
          </small>
        </div>
      </div>

      <div v-if="legacySlotCount" class="slot-legacy-notice">
        <AppIcon name="alert" :size="14" />
        <span>
          有 {{ legacySlotCount }} 个历史号源早于当前预约提前期，已自动置灰不可预约；
          历史配置不会自动删除，已确认预约也不受影响。
        </span>
      </div>

      <div v-if="isReadonly" class="slot-readonly-note">
        <AppIcon name="shield" :size="14" />
        只读查看：可浏览各专家的可预约号源，不能批量配置或保存。
      </div>

      <section v-if="!isReadonly" class="batch-card slot-batch-card">
        <div class="batch-card__head">
          <h3><AppIcon name="sparkles" :size="15" /> 批量设置可约日</h3>
          <span>先加入草稿，最后在页面底部统一保存</span>
        </div>
        <div class="slot-batch-steps">
          <span><i>1</i>选专家</span>
          <span><i>2</i>填范围</span>
          <span><i>3</i>点日期微调</span>
          <span><i>4</i>统一保存</span>
        </div>
        <div class="field">
          <label>快捷范围 <span>只调整日期，不会立即保存</span></label>
          <div class="batch-card__presets slot-range-presets">
            <button type="button" @click="quickRange(7)">未来 7 天</button>
            <button type="button" @click="quickRange(14)">未来 14 天</button>
            <button type="button" @click="quickRange(30)">未来 30 天</button>
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label>开始日期</label>
            <input v-model="batchFrom" type="date" :min="batchMinDate" />
            <span class="field-help">最早从 {{ batchMinDate }} 开始</span>
          </div>
          <div class="field">
            <label>结束日期</label>
            <input v-model="batchTo" type="date" />
          </div>
        </div>
        <div class="field">
          <label>每周可约日</label>
          <div class="weekday-chips">
            <button
              v-for="(label, index) in weekLabels"
              :key="label"
              type="button"
              :class="{ 'is-active': batchWeekdays.includes(index) }"
              @click="toggleWeekday(index)"
            >
              {{ label }}
            </button>
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label>每日号源</label>
            <input v-model.number="batchCapacity" type="number" inputmode="numeric" min="0" max="30" />
          </div>
          <div class="field">
            <label>设置给谁</label>
            <AppSelect
              v-model="batchScope"
              :options="batchScopeOptions"
              title="选择设置范围"
            />
          </div>
        </div>
        <div class="slot-batch-summary">
          <AppIcon name="alert" :size="13" />
          <span>{{ batchSummary }}</span>
        </div>
        <button class="btn btn--soft btn--block" type="button" @click="applyBatch">
          <AppIcon name="plus" :size="14" />
          加入待保存
        </button>
        <p class="batch-card__hint">
          号源数不会低于已预约人数；早于专家提前预约周期的日期会自动跳过。批量加入后仍可点日历中的某一天单独微调。
        </p>
      </section>

      <div class="slot-month-nav">
        <button class="icon-button" type="button" aria-label="上个月" @click="shiftMonth(-1)">
          <AppIcon name="chevronLeft" :size="16" />
        </button>
        <strong>{{ monthLabel }}</strong>
        <button class="icon-button" type="button" aria-label="下个月" @click="shiftMonth(1)">
          <AppIcon name="chevronRight" :size="16" />
        </button>
      </div>

      <div class="slot-calendar">
        <div class="slot-weekdays">
          <span v-for="day in weekLabels" :key="day">{{ day }}</span>
        </div>
        <div class="slot-grid">
          <span v-for="blank in leadingBlanks" :key="`blank-${blank}`" class="slot-cell is-blank"></span>
          <button
            v-for="cell in calendarCells"
            :key="cell.date"
            class="slot-cell"
            :class="{
              'has-capacity': cell.value > 0,
              'is-off': cell.value <= 0,
              'is-today': cell.date === today,
              'is-past': cell.past,
              'is-lead': cell.beforeLead,
              'is-changed': cell.changed,
              'is-manual': cell.booked > 0
            }"
            type="button"
            :disabled="isReadonly || cell.past || cell.beforeLead"
            @click="cycle(cell)"
          >
            <span class="slot-cell__day">{{ cell.day }}</span>
            <strong>{{ cell.value ? cell.value : "—" }}</strong>
            <small>
              {{ cell.beforeLead ? "未到约期" : cell.booked ? `已约 ${cell.booked}` : "可约" }}
            </small>
          </button>
        </div>
      </div>
      <p class="slot-legend">
        <i class="is-open"></i> 可配置
        <i class="is-full"></i> 已有预约
        <i class="is-manual"></i> 人工占用
        <i class="is-changed"></i> 本次修改
        <i class="is-lead"></i> 未到预约周期
      </p>
    </template>
    </template>

    <div v-if="!isReadonly && hospitalId && experts.length" class="slot-savebar">
      <span>{{ pendingCount ? `${pendingCount} 处修改未保存` : "暂无修改" }}</span>
      <div>
        <button class="btn btn--ghost btn--sm" type="button" :disabled="!pendingCount" @click="resetDraft">
          重置
        </button>
        <button class="btn btn--primary btn--sm" type="button" :disabled="!pendingCount" @click="saveAll">
          统一保存
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { useAdminScope } from "@/composables/useAdminScope";
import { usePageScroll } from "@/composables/usePageScroll";
import { isoDate } from "@/utils/date";
import { tierMeta } from "@/utils/coverage";
import { expertLeadDays, expertThumbUrl } from "@/utils/expert";
import AppIcon from "@/components/AppIcon.vue";
import AdminHospitalScope from "@/components/admin/AdminHospitalScope.vue";
import AppSelect from "@/components/AppSelect.vue";

defineOptions({ name: "AdminSlots" });
usePageScroll("AdminSlots");

const catalog = useCatalogStore();
const booking = useBookingStore();
const session = useSessionStore();
const ui = useUiStore();
const { scopeHospitalId: hospitalId } = useAdminScope("AdminSlots");
const isReadonly = computed(() => !session.canEditAdmin);
const weekLabels = ["日", "一", "二", "三", "四", "五", "六"];
const today = isoDate(new Date());
const expertId = ref("");
const doctorSearch = ref("");
const month = ref(today.slice(0, 7));
const drafts = reactive({});
const batchFrom = ref("");
const batchTo = ref("");
const batchWeekdays = ref([1, 2, 3, 4, 5]);
const batchCapacity = ref(1);
const batchScope = ref("one");
const batchScopeOptions = [
  { value: "one", label: "当前专家" },
  { value: "hospital", label: "本院全部专家" }
];

const experts = computed(() =>
  catalog.publishedExperts
    .filter((expert) => expert.hospitalId === hospitalId.value)
    .sort((a, b) => {
      const order = ["elite", "director", "specialist"];
      return (
        order.indexOf(a.tier) - order.indexOf(b.tier) ||
        a.name.localeCompare(b.name, "zh-CN")
      );
    })
);
const selectedExpert = computed(() => catalog.expertById(expertId.value));
const batchMinDate = computed(() =>
  selectedExpert.value ? leadDateFor(selectedExpert.value) : today
);
const legacySlotCount = computed(() => {
  if (!selectedExpert.value) return 0;
  const lead = leadDateFor(selectedExpert.value);
  return Object.entries(catalog.slots[selectedExpert.value.id] || {}).filter(
    ([date, capacity]) => date < lead && Number(capacity) > 0
  ).length;
});
const visibleExperts = computed(() => {
  const q = doctorSearch.value.trim().toLowerCase();
  if (!q) return experts.value;
  return experts.value.filter((expert) =>
    `${expert.name} ${expert.dept} ${expert.deptTitle} ${expert.specialty} ${tierTitle(expert.tier)}`
      .toLowerCase()
      .includes(q)
  );
});
const monthParts = computed(() => month.value.split("-").map(Number));
const year = computed(() => monthParts.value[0]);
const monthNumber = computed(() => monthParts.value[1]);
const monthLabel = computed(() => `${year.value} 年 ${monthNumber.value} 月`);
const leadingBlanks = computed(
  () => new Date(year.value, monthNumber.value - 1, 1, 12).getDay()
);
const calendarCells = computed(() => {
  if (!selectedExpert.value) return [];
  const days = new Date(year.value, monthNumber.value, 0, 12).getDate();
  const leadDate = leadDateFor(selectedExpert.value);
  return Array.from({ length: days }, (_, index) => {
    const day = index + 1;
    const date = `${year.value}-${String(monthNumber.value).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const base = baseValue(expertId.value, date);
    const value = draftValue(expertId.value, date);
    return {
      date,
      day,
      value,
      booked: booking.bookedCount(expertId.value, date),
      past: date < today,
      beforeLead: date < leadDate,
      changed: value !== base
    };
  });
});
const pendingCount = computed(() => {
  let total = 0;
  Object.entries(drafts).forEach(([doctorId, dates]) => {
    Object.entries(dates || {}).forEach(([date, value]) => {
      if (Number(value) !== baseValue(doctorId, date)) total += 1;
    });
  });
  return total;
});
const batchSummary = computed(() => {
  const scopeLabel =
    batchScope.value === "hospital"
      ? "本院全部专家"
      : `当前专家 · ${selectedExpert.value?.name || ""}`;
  const weekdayText = batchWeekdays.value.length
    ? batchWeekdays.value
        .slice()
        .sort((a, b) => a - b)
        .map((day) => weekLabels[day])
        .join("、")
    : "未选择";
  return `${scopeLabel} · 每周 ${weekdayText} · 每日 ${batchCapacity.value} 个 · ${
    batchFrom.value || "未选"
  } 至 ${batchTo.value || "未选"}`;
});

watch(
  experts,
  (items) => {
    if (!expertId.value && items.length) expertId.value = items[0].id;
    if (expertId.value && !items.some((item) => item.id === expertId.value)) {
      expertId.value = items[0]?.id || "";
    }
  },
  { immediate: true }
);

watch(
  selectedExpert,
  (doctor) => {
    if (!doctor) return;
    const lead = leadDateFor(doctor);
    month.value = lead.slice(0, 7);
    if (!batchFrom.value || batchFrom.value < lead) batchFrom.value = lead;
    if (!batchTo.value || batchTo.value < batchFrom.value) {
      batchTo.value = addDays(batchFrom.value, 30);
    }
  },
  { immediate: true }
);

watch(batchFrom, (value) => {
  if (!selectedExpert.value || !value) return;
  const lead = leadDateFor(selectedExpert.value);
  if (value < lead) batchFrom.value = lead;
});

function tierTitle(tier) {
  const meta = tierMeta(tier);
  return meta.name.split(" · ")[1] || meta.short;
}

function addDays(value, count) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + count);
  return isoDate(date);
}

function leadDateFor(doctor) {
  return addDays(today, expertLeadDays(doctor));
}

function availableDays(doctor) {
  return catalog.availableDatesForExpert(doctor.id).length;
}

function baseValue(doctorId, date) {
  return Number(catalog.slots[doctorId]?.[date] || 0);
}

function draftValue(doctorId, date) {
  const value = drafts[doctorId]?.[date];
  return value === undefined ? baseValue(doctorId, date) : Number(value);
}

function setDraft(doctorId, date, value) {
  if (!drafts[doctorId]) drafts[doctorId] = {};
  drafts[doctorId][date] = Math.max(0, Math.min(30, Number(value) || 0));
}

function onHospitalChange() {
  expertId.value = "";
  resetDraft();
}

function shiftMonth(delta) {
  const next = new Date(year.value, monthNumber.value - 1 + delta, 1, 12);
  month.value = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
}

function cycle(cell) {
  if (isReadonly.value || !cell.date || cell.past || cell.beforeLead) return;
  const next = cell.value >= 3 ? 0 : cell.value + 1;
  if (next < cell.booked) {
    ui.toast(`该日已有 ${cell.booked} 个预约，数量不能低于已预约数`);
    return;
  }
  setDraft(expertId.value, cell.date, next);
}

function toggleWeekday(index) {
  batchWeekdays.value = batchWeekdays.value.includes(index)
    ? batchWeekdays.value.filter((item) => item !== index)
    : [...batchWeekdays.value, index];
}

function quickRange(days) {
  const lead = leadDateFor(selectedExpert.value);
  batchFrom.value = lead;
  batchTo.value = addDays(lead, days);
  month.value = lead.slice(0, 7);
}

function applyBatch() {
  if (isReadonly.value) return;
  const minimumStart = leadDateFor(selectedExpert.value);
  if (batchFrom.value && batchFrom.value < minimumStart) {
    batchFrom.value = minimumStart;
  }
  if (!batchFrom.value || !batchTo.value || batchFrom.value > batchTo.value) {
    ui.error("请选择正确的日期范围。");
    return;
  }
  if (!batchWeekdays.value.length) {
    ui.error("请至少选择一个星期。");
    return;
  }
  const capacity = Math.max(0, Math.min(30, Number(batchCapacity.value) || 0));
  const doctors =
    batchScope.value === "hospital" ? experts.value : [selectedExpert.value];
  let applied = 0;
  let adjusted = 0;
  let skipped = 0;
  for (const doctor of doctors) {
    if (!doctor) continue;
    const leadDate = leadDateFor(doctor);
    const date = new Date(`${batchFrom.value}T12:00:00`);
    const end = new Date(`${batchTo.value}T12:00:00`);
    while (date <= end) {
      if (batchWeekdays.value.includes(date.getDay())) {
        const iso = isoDate(date);
        if (iso < leadDate) {
          skipped += 1;
        } else {
          const booked = booking.bookedCount(doctor.id, iso);
          const value = Math.max(capacity, booked);
          if (value !== capacity) adjusted += 1;
          setDraft(doctor.id, iso, value);
          applied += 1;
        }
      }
      date.setDate(date.getDate() + 1);
    }
  }
  month.value = batchFrom.value.slice(0, 7);
  ui.success(
    `已加入待保存：${doctors.length} 位专家、${applied} 个日期${
      adjusted ? `，${adjusted} 天因已有预约自动抬高` : ""
    }${skipped ? `，跳过 ${skipped} 个早于预约周期的日期` : ""}`
  );
}

function resetDraft() {
  Object.keys(drafts).forEach((key) => delete drafts[key]);
}

async function saveAll() {
  if (isReadonly.value) return;
  if (!pendingCount.value) return;
  for (const [id, map] of Object.entries(drafts)) {
    for (const [date, capacity] of Object.entries(map)) {
      const booked = booking.bookedCount(id, date);
      if (Number(capacity) < booked) {
        ui.error(
          `${catalog.expertById(id)?.name || id} ${date} 已预约 ${booked} 个，不能保存为 ${capacity}`
        );
        return;
      }
    }
  }
  const result = await catalog.saveSlotDrafts(JSON.parse(JSON.stringify(drafts)));
  if (result && result.ok === false) {
    ui.error(result.message || "号源保存失败，请稍后重试。");
    return;
  }
  resetDraft();
  ui.success("号源已统一保存，并已更新日历。");
  booking.logOperation("号源保存", "管理员统一保存专家整天号源", {
    entityType: "slot"
  });
}
</script>
