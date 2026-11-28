<template>
  <div class="screen admin-slots-page">
    <PageHeader
      title="号源配置"
      eyebrow="按专家 × 整天配置"
      subtitle="点击日期循环调整 0–3，支持统一保存与跨专家批量设置"
      :back="false"
    />
    <section class="slot-configurator section-gutter">
      <div class="slot-step">
        <span>1</span>
        <div>
          <strong>选择医院与专家</strong>
          <p>每家医院运营只能维护本院专家号源</p>
        </div>
      </div>
      <div class="slot-control-grid">
        <label v-if="session.isSuperadmin" class="form-field">
          <span>履约医院</span>
          <span class="form-select">
            <select v-model="hospitalId" @change="onHospitalChange">
              <option v-for="item in catalog.activeHospitals" :key="item.id" :value="item.id">{{ item.name }}</option>
            </select>
            <AppIcon name="chevronDown" :size="15" />
          </span>
        </label>
        <label class="form-field">
          <span>专家</span>
          <span class="form-select">
            <select v-model="expertId">
              <option v-for="item in experts" :key="item.id" :value="item.id">
                {{ item.name }} · {{ tierMeta(item.tier).short }} · {{ item.dept }}
              </option>
            </select>
            <AppIcon name="chevronDown" :size="15" />
          </span>
        </label>
      </div>
    </section>

    <section class="slot-configurator section-gutter">
      <div class="slot-step">
        <span>2</span>
        <div>
          <strong>选择月份</strong>
          <p>活动时间默认一整天，不需要配置上午/下午</p>
        </div>
      </div>
      <div class="slot-month-rail no-edge-clip">
        <button
          v-for="item in monthOptions"
          :key="item.value"
          type="button"
          :class="{ 'is-active': month === item.value }"
          @click="month = item.value"
        >
          {{ item.label }}
          <small>{{ monthAvailable(item.value) }} 天有号</small>
        </button>
      </div>
    </section>

    <section class="slot-configurator section-gutter">
      <div class="slot-step is-row">
        <span>3</span>
        <div>
          <strong>配置每日数量</strong>
          <p>点击日期数字循环切换；有预约的日期不能调到已预约数量以下</p>
        </div>
        <button type="button" class="text-link" @click="batchOpen = true">跨专家批量</button>
      </div>
      <div class="slot-quick-bar">
        <label>
          数量
          <input v-model.number="quickCapacity" type="number" min="0" max="9" />
        </label>
        <button type="button" @click="applyRule('weekdays')">工作日</button>
        <button type="button" @click="applyRule('all')">全月</button>
        <button type="button" @click="applyRule('weekends')">周末</button>
        <button type="button" class="is-danger" @click="applyRule('clear')">清空</button>
      </div>
      <div class="slot-legend">
        <span><i class="is-empty"></i>0</span>
        <span><i class="is-one"></i>1</span>
        <span><i class="is-two"></i>2</span>
        <span><i class="is-three"></i>3+</span>
        <em>括号内为已预约</em>
      </div>
      <div class="slot-calendar-head">
        <span v-for="day in ['一', '二', '三', '四', '五', '六', '日']" :key="day">周{{ day }}</span>
      </div>
      <div class="slot-calendar">
        <button
          v-for="cell in calendarCells"
          :key="cell.date || cell.blank"
          type="button"
          :disabled="!cell.date || cell.past"
          :class="[
            cell.date ? slotClass(cell.value) : 'is-blank',
            { 'is-today': cell.date === today, 'is-past': cell.past }
          ]"
          @click="cycle(cell)"
        >
          <template v-if="cell.date">
            <strong>{{ cell.day }}</strong>
            <span>{{ cell.value }}</span>
            <small v-if="cell.booked">({{ cell.booked }})</small>
            <i v-if="cell.pending" class="slot-pending-dot"></i>
          </template>
        </button>
      </div>
      <div class="slot-summary-bar">
        <div>
          <small>当前专家 / 本月</small>
          <strong>{{ monthCapacity }} 个号源 · {{ pendingCount }} 处未保存</strong>
        </div>
        <button type="button" class="btn btn--primary" :disabled="pendingCount === 0" @click="saveAll">
          统一保存
          <AppIcon name="check" :size="16" />
        </button>
      </div>
    </section>

    <BottomSheet
      v-model="batchOpen"
      title="跨专家批量配置"
      eyebrow="一次设置多位专家"
      subtitle="仅修改当前月份；保存后日历即时更新"
    >
      <div class="batch-expert-list">
        <label v-for="item in experts" :key="item.id">
          <input v-model="batchExpertIds" type="checkbox" :value="item.id" />
          <span>
            <strong>{{ item.name }}</strong>
            <small>{{ tierMeta(item.tier).short }} · {{ item.dept }}</small>
          </span>
        </label>
      </div>
      <div class="form-grid-2">
        <label class="form-field">
          <span>每日数量</span>
          <input v-model.number="batchCapacity" type="number" min="0" max="9" />
        </label>
        <label class="form-field">
          <span>应用日期</span>
          <span class="form-select">
            <select v-model="batchScope">
              <option value="weekdays">仅工作日</option>
              <option value="all">全月日期</option>
              <option value="weekends">仅周末</option>
            </select>
            <AppIcon name="chevronDown" :size="15" />
          </span>
        </label>
      </div>
      <p class="detail-note">批量操作先写入待保存草稿，仍需点击页面底部“统一保存”才会持久化。</p>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="batchOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="applyBatch">加入批量草稿</button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { isoDate, monthDates } from "@/utils/date";
import { tierMeta } from "@/utils/coverage";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import BottomSheet from "@/components/BottomSheet.vue";

const catalog = useCatalogStore();
const booking = useBookingStore();
const session = useSessionStore();
const ui = useUiStore();
const hospitalId = ref(
  session.isSuperadmin
    ? catalog.currentHospital?.id || catalog.activeHospitals[0]?.id || ""
    : session.adminHospitalId
);
const expertId = ref("");
const month = ref(new Date().getMonth() + 1);
const quickCapacity = ref(1);
const drafts = reactive({});
const batchOpen = ref(false);
const batchExpertIds = ref([]);
const batchCapacity = ref(1);
const batchScope = ref("weekdays");
const today = isoDate(new Date());
const experts = computed(() =>
  catalog.publishedExperts
    .filter((expert) => expert.hospitalId === hospitalId.value)
    .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"))
);
const selectedExpert = computed(() => catalog.expertById(expertId.value));
const monthOptions = computed(() => {
  const now = new Date();
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() + index, 1);
    return {
      value: date.getMonth() + 1,
      year: date.getFullYear(),
      label: `${date.getMonth() + 1}月`
    };
  });
});
const selectedMonthOption = computed(
  () =>
    monthOptions.value.find((item) => item.value === month.value) ||
    monthOptions.value[0]
);
const calendarCells = computed(() => {
  if (!expertId.value) return [];
  const dates = monthDates(
    month.value,
    selectedMonthOption.value?.year
  );
  const firstDay = new Date(`${dates[0]}T00:00:00`).getDay();
  const leading = firstDay === 0 ? 6 : firstDay - 1;
  const cells = Array.from({ length: leading }, (_, index) => ({
    blank: `blank-${index}`
  }));
  dates.forEach((date) => {
    const pendingValue = drafts[expertId.value]?.[date];
    const value =
      pendingValue !== undefined
        ? Number(pendingValue)
        : Number(catalog.slots[expertId.value]?.[date] || 0);
    cells.push({
      date,
      day: Number(date.slice(8, 10)),
      value,
      booked: booking.bookedCount(expertId.value, date),
      past: date < today,
      pending: pendingValue !== undefined
    });
  });
  return cells;
});
const pendingCount = computed(() =>
  Object.values(drafts).reduce(
    (sum, map) => sum + Object.keys(map || {}).length,
    0
  )
);
const monthCapacity = computed(() =>
  calendarCells.value.reduce(
    (sum, cell) => sum + (cell.date ? Number(cell.value || 0) : 0),
    0
  )
);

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

function onHospitalChange() {
  expertId.value = "";
}

function ensureDraft(key) {
  if (!drafts[key]) drafts[key] = {};
  return drafts[key];
}

function setDraft(key, date, value) {
  ensureDraft(key)[date] = value;
}

function cycle(cell) {
  if (!cell.date || cell.past) return;
  const max = 3;
  const next = cell.value >= max ? 0 : cell.value + 1;
  if (next < cell.booked) {
    ui.toast(`该日已有 ${cell.booked} 个预约，数量不能低于已预约数`);
    return;
  }
  setDraft(expertId.value, cell.date, next);
}

function targetDates(scope) {
  return monthDates(
    month.value,
    selectedMonthOption.value?.year
  ).filter((date) => {
    if (date < today) return false;
    const day = new Date(`${date}T00:00:00`).getDay();
    if (scope === "weekdays") return day >= 1 && day <= 5;
    if (scope === "weekends") return day === 0 || day === 6;
    return true;
  });
}

function applyRule(scope) {
  if (!expertId.value) return;
  const capacity = scope === "clear" ? 0 : Math.max(0, Number(quickCapacity.value) || 0);
  const dates = targetDates(scope === "clear" ? "all" : scope);
  for (const date of dates) {
    if (booking.bookedCount(expertId.value, date) > capacity) {
      ui.error(`${date} 已预约 ${booking.bookedCount(expertId.value, date)} 个，不能设为 ${capacity}`);
      return;
    }
    setDraft(expertId.value, date, capacity);
  }
  ui.success("已加入草稿，请点击“统一保存”");
}

function applyBatch() {
  if (!batchExpertIds.value.length) {
    ui.error("请选择至少一位专家。");
    return;
  }
  const capacity = Math.max(0, Number(batchCapacity.value) || 0);
  const dates = targetDates(batchScope.value);
  for (const id of batchExpertIds.value) {
    for (const date of dates) {
      if (booking.bookedCount(id, date) > capacity) {
        ui.error(
          `${catalog.expertById(id)?.name || id} 在 ${date} 已预约 ${booking.bookedCount(
            id,
            date
          )} 个，批量设置值过低。`
        );
        return;
      }
    }
  }
  batchExpertIds.value.forEach((id) => {
    dates.forEach((date) => setDraft(id, date, capacity));
  });
  batchOpen.value = false;
  ui.success("已加入批量草稿，请统一保存");
}

async function saveAll() {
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
  Object.keys(drafts).forEach((key) => delete drafts[key]);
  const affected = Object.keys(catalog.slots).length;
  ui.success(`号源已统一保存并更新日历（${affected} 位专家配置已同步）`);
  booking.logOperation("号源保存", "管理员统一保存专家整天号源", {
    entityType: "slot"
  });
}

function monthAvailable(monthValue) {
  if (!expertId.value) return 0;
  const option = monthOptions.value.find((item) => item.value === monthValue);
  return Object.entries(catalog.slots[expertId.value] || {}).filter(
    ([date, count]) =>
      Number(date.slice(5, 7)) === monthValue &&
      (!option?.year || Number(date.slice(0, 4)) === option.year) &&
      Number(count) > 0
  ).length;
}

function slotClass(value) {
  if (!value) return "is-empty";
  if (value === 1) return "is-one";
  if (value === 2) return "is-two";
  return "is-three";
}
</script>
