<template>
  <div class="screen booking-screen">
    <PageHeader
      :title="step === 1 ? '发起活动预约' : '确认预约'"
      :eyebrow="step === 1 ? '活动需求' : '信息确认'"
      :subtitle="step === 1 ? '专家为必选项，时令主题可选' : '提交后由院方项目负责人接单'"
      fallback="/"
      sticky
    >
      <template #actions>
        <span class="booking-step">{{ step }}/2</span>
      </template>
    </PageHeader>

    <div class="booking-progress">
      <div :class="{ 'is-active': step >= 1 }">
        <span><AppIcon v-if="step > 1" name="check" :size="13" /><template v-else>1</template></span>
        活动需求
      </div>
      <i></i>
      <div :class="{ 'is-active': step >= 2 }">
        <span>2</span>
        确认提交
      </div>
    </div>

    <template v-if="step === 1">
      <section class="booking-section section-gutter">
        <div class="booking-section__head">
          <span>01</span>
          <div>
            <h2>服务类型</h2>
            <p>选择后仅展示可提供该服务的专家</p>
          </div>
        </div>
        <div class="booking-service-grid">
          <button
            v-for="item in SERVICES"
            :key="item.id"
            type="button"
            class="booking-service-card"
            :class="{ 'is-active': service === item.id }"
            @click="setService(item.id)"
          >
            <span><AppIcon :name="serviceIcon(item.id)" :size="21" /></span>
            <strong>{{ item.label }}</strong>
            <small>{{ item.desc }}</small>
            <em>{{ serviceCount(item.id) }} 位可约</em>
          </button>
        </div>
        <div v-if="serviceCount(service) === 0" class="booking-demand-tip">
          <AppIcon name="info" :size="18" />
          <span>
            当前城市暂无该服务的公开号源。专家为预约必选项，请通过下方提需由院方协调。
          </span>
          <RouterLink to="/demands/new" class="text-link">发起提需</RouterLink>
        </div>
      </section>

      <section class="booking-section section-gutter">
        <div class="booking-section__head">
          <span>02</span>
          <div>
            <h2>履约医院</h2>
            <p>专家与号源须属于同一家医院</p>
          </div>
        </div>
        <button type="button" class="booking-hospital-select" @click="hospitalOpen = true">
          <span><AppIcon name="hospital" :size="20" /></span>
          <div>
            <strong>{{ hospital?.name }}</strong>
            <small>{{ hospital?.city }} · {{ hospital?.address }}</small>
          </div>
          <AppIcon name="chevronRight" :size="17" />
        </button>
      </section>

      <section class="booking-section section-gutter">
        <div class="booking-section__head">
          <span>03</span>
          <div>
            <h2>选择专家 <em>必选</em></h2>
            <p>点击专家卡片可先查看详情，点击“选择”完成本次选择</p>
          </div>
        </div>
        <button
          v-if="selectedExpert"
          type="button"
          class="booking-selected-expert"
          @click="expertOpen = true"
        >
          <img :src="assetUrl(selectedExpert.photoCard || selectedExpert.avatar)" alt="" />
          <div>
            <span class="tier-tag" :class="`tier-tag--${selectedExpert.tier}`">
              {{ tierMeta(selectedExpert.tier).short }}
            </span>
            <strong>{{ selectedExpert.name }}</strong>
            <small>{{ selectedExpert.deptTitle }} · {{ selectedExpert.dept }}</small>
            <em>{{ selectedExpert.specialty }}</em>
          </div>
          <AppIcon name="chevronRight" :size="18" />
        </button>
        <button v-else type="button" class="expert-empty-select" @click="expertOpen = true">
          <span><AppIcon name="users" :size="25" /></span>
          <strong>请选择专家</strong>
          <small>当前条件下共有 {{ eligibleExperts.length }} 位服务专家</small>
          <AppIcon name="chevronRight" :size="17" />
        </button>
      </section>

      <section class="booking-section section-gutter">
        <div class="booking-section__head">
          <span>04</span>
          <div>
            <h2>预约日期 <em>必选</em></h2>
            <p>号源按整天配置，选择后仅展示对应月份的时令主题</p>
          </div>
        </div>
        <div v-if="selectedExpert" class="booking-month-tabs">
          <button
            v-for="item in monthTabs"
            :key="item.month"
            type="button"
            :class="{ 'is-active': activeMonth === item.month }"
            @click="activeMonth = item.month"
          >
            {{ item.month }}月
            <span>{{ item.count }}</span>
          </button>
        </div>
        <div v-if="selectedExpert && monthDateOptions.length" class="booking-date-grid">
          <button
            v-for="item in monthDateOptions"
            :key="item.date"
            type="button"
            :disabled="item.remaining <= 0"
            :class="{ 'is-active': date === item.date, 'is-disabled': item.remaining <= 0 }"
            @click="selectDate(item.date)"
          >
            <strong>{{ item.day }}</strong>
            <span>{{ item.week }}</span>
            <small>{{ item.remaining > 0 ? `余${item.remaining}` : "满" }}</small>
          </button>
        </div>
        <div v-else-if="selectedExpert" class="inline-empty">
          {{ activeMonth }}月暂无可约日期{{ lockedMonth ? "" : "，请切换月份" }}。
        </div>
        <div v-else class="inline-empty">请先选择专家，再选择可预约日期。</div>
      </section>

      <section class="booking-section section-gutter">
        <div class="booking-section__head">
          <span>05</span>
          <div>
            <h2>时令活动主题 <i>可选</i></h2>
            <p>{{ dateMonth ? `${dateMonth}月时令` : "选择活动日期后展示对应月份主题" }}</p>
          </div>
        </div>
        <div v-if="!date" class="inline-empty">选择预约日期后，可查看该日期所在月份的时令主题。</div>
        <div v-else-if="dateTheme" class="booking-theme-card">
          <div class="booking-theme-card__head">
            <span>{{ dateMonth }}月</span>
            <div>
              <strong>{{ headline(dateTheme.season) }}</strong>
              <small>{{ dateTheme.focus }}</small>
            </div>
          </div>
          <div v-if="availableTopics.length" class="booking-topic-options">
            <button
              v-for="topic in availableTopics"
              :key="topic.id"
              type="button"
              class="booking-topic-option"
              :class="{ 'is-active': selectedTopic?.id === topic.id }"
              @click="toggleTopic(topic)"
            >
              <span>
                <small>{{ topic.dept }} · {{ topic.professionalTitle }}</small>
                <strong>{{ topic.title }}</strong>
                <em>覆盖：{{ topic.coverageLabels?.join("、") || topic.coverage }}</em>
              </span>
              <i>
                <AppIcon
                  :name="selectedTopic?.id === topic.id ? 'check' : 'plus'"
                  :size="15"
                />
              </i>
            </button>
          </div>
          <div v-else class="inline-empty">
            当前专家在 {{ dateMonth }}月没有绑定本城市的时令课题。可不选时令主题，
            直接填写常规活动主题。
          </div>
        </div>
        <div v-else class="inline-empty">
          当前医院 {{ dateMonth }}月暂无时令主题配置。
        </div>
      </section>

      <section class="booking-section section-gutter">
        <div class="booking-section__head">
          <span>06</span>
          <div>
            <h2>活动需求</h2>
            <p>带 * 项为必填，提交前会集中校验</p>
          </div>
        </div>
        <div class="booking-form">
          <label class="form-field">
            <span>活动主题 <em>*</em></span>
            <input
              v-model.trim="form.activityTheme"
              :disabled="Boolean(selectedTopic)"
              placeholder="如：职工心脑血管健康守护"
            />
            <small v-if="selectedTopic">已使用时令课题，如无需该主题可再次点击取消。</small>
          </label>
          <div class="form-grid-2">
            <label class="form-field">
              <span>参与人群 <em>*</em></span>
              <input v-model.trim="form.participants" placeholder="如：企业员工及家属" />
            </label>
            <label class="form-field">
              <span>预计人数 <em>*</em></span>
              <input
                v-model.number="form.estimatedPeople"
                type="number"
                inputmode="numeric"
                min="1"
                placeholder="如：80"
              />
            </label>
          </div>
          <div class="form-grid-2">
            <label class="form-field">
              <span>活动省份</span>
              <input :value="catalog.currentProvince" disabled />
            </label>
            <label class="form-field">
              <span>活动城市</span>
              <input :value="catalog.currentCity" disabled />
            </label>
          </div>
          <label class="form-field">
            <span>场地名称</span>
            <input
              v-model.trim="form.venueName"
              placeholder="如：企业总部报告厅，可后续在预约详情中补充"
            />
          </label>
          <label class="form-field">
            <span>详细活动地址 <em>*</em></span>
            <textarea
              v-model.trim="form.address"
              rows="3"
              placeholder="请输入企业园区、楼栋与场地地址"
            ></textarea>
            <small>如暂未确定场地，可先填写意向区域，后续在预约详情中更新。</small>
          </label>
          <label class="form-field">
            <span>补充说明</span>
            <textarea
              v-model.trim="form.clientNote"
              rows="3"
              placeholder="如场地条件、时间偏好、特殊人群等"
            ></textarea>
          </label>
        </div>
      </section>
      <div class="booking-spacer"></div>
      <div class="booking-bottom-bar">
        <div>
          <small>{{ serviceLabel }}</small>
          <strong>{{ selectedExpert?.name || "请选择专家" }}</strong>
        </div>
        <button type="button" class="btn btn--primary" @click="nextStep">
          下一步
          <AppIcon name="arrowRight" :size="16" />
        </button>
      </div>
    </template>

    <template v-else>
      <section class="booking-summary-hero section-gutter">
        <span><AppIcon name="calendar" :size="18" /> 活动预约</span>
        <h1>{{ form.activityTheme }}</h1>
        <div>
          <em>{{ serviceLabel }}</em>
          <em>{{ formatDateZh(date) }}</em>
          <em>{{ hospital?.short || hospital?.name }}</em>
        </div>
      </section>
      <section class="detail-card section-gutter booking-summary-card">
        <dl class="summary-list">
          <div><dt>专家</dt><dd>{{ selectedExpert?.name }} · {{ selectedExpert?.deptTitle }}</dd></div>
          <div><dt>医院</dt><dd class="is-strong">{{ hospital?.name }}</dd></div>
          <div><dt>活动日期</dt><dd>{{ formatDateZh(date) }}</dd></div>
          <div v-if="form.venueName"><dt>场地名称</dt><dd>{{ form.venueName }}</dd></div>
          <div><dt>活动地址</dt><dd>{{ form.province }} {{ form.city }} {{ form.address }}</dd></div>
          <div><dt>参与人群</dt><dd>{{ form.participants }}</dd></div>
          <div><dt>预计人数</dt><dd>{{ form.estimatedPeople }} 人</dd></div>
          <div>
            <dt>联系人</dt>
            <dd>
              {{ session.currentUser?.name }} ·
              <a class="tel-link" :href="`tel:${session.currentUser?.contactPhone}`">
                {{ session.currentUser?.contactPhone }}
              </a>
            </dd>
          </div>
          <div v-if="selectedTopic"><dt>时令主题</dt><dd>{{ selectedTopic.title }}</dd></div>
          <div v-if="form.clientNote"><dt>补充说明</dt><dd>{{ form.clientNote }}</dd></div>
        </dl>
      </section>
      <section class="booking-process-card section-gutter">
        <div><span>1</span><p><strong>提交预约</strong>进入待接单，不直接派单到个人。</p></div>
        <div><span>2</span><p><strong>院方接单</strong>接单的运营人员自动成为项目对接人。</p></div>
        <div><span>3</span><p><strong>方案确认</strong>院方完善时间、地点、流程后由机构确认。</p></div>
      </section>
      <label class="check-row check-row--block section-gutter">
        <input v-model="agreed" type="checkbox" />
        <span>我已确认以上信息，并同意院方项目组联系确认活动细节。</span>
      </label>
      <div class="booking-spacer"></div>
      <div class="booking-bottom-bar">
        <button type="button" class="btn btn--ghost" @click="step = 1">上一步</button>
        <button
          type="button"
          class="btn btn--primary"
          :disabled="submitting"
          @click="submit"
        >
          {{ submitting ? "提交中…" : "提交预约" }}
          <AppIcon v-if="!submitting" name="check" :size="17" />
        </button>
      </div>
    </template>

    <BottomSheet
      v-model="expertOpen"
      title="选择专家"
      eyebrow="服务类型与履约城市已关联筛选"
      :subtitle="`${serviceLabel} · ${hospital?.name}`"
      full
    >
      <div class="expert-picker-filters">
        <span>{{ eligibleExperts.length }} 位可提供服务</span>
        <small>仅展示可履约当前城市的专家</small>
      </div>
      <div class="expert-picker-list">
        <article
          v-for="item in eligibleExperts"
          :key="item.id"
          class="expert-picker-card"
          :class="{ 'is-selected': selectedExpert?.id === item.id }"
        >
          <img :src="assetUrl(item.photoCard || item.avatar)" alt="" />
          <div @click="previewExpert(item)">
            <span class="tier-tag" :class="`tier-tag--${item.tier}`">
              {{ tierMeta(item.tier).short }}
            </span>
            <strong>{{ item.name }}</strong>
            <small>{{ item.deptTitle }} · {{ item.dept }}</small>
            <p>{{ item.specialty }}</p>
            <em :class="{ 'is-open': dateCount(item) > 0 }">
              {{ dateCount(item) ? `可约 ${dateCount(item)} 天` : "暂无可约日" }}
            </em>
          </div>
          <button
            type="button"
            class="expert-picker-card__select"
            :class="{ 'is-selected': selectedExpert?.id === item.id }"
            :disabled="dateCount(item) === 0"
            @click="chooseExpert(item)"
          >
            <AppIcon
              :name="selectedExpert?.id === item.id ? 'check' : 'plus'"
              :size="16"
            />
          </button>
        </article>
      </div>
    </BottomSheet>
    <HospitalSwitcher v-model="hospitalOpen" @selected="onHospitalSelected" />
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { SERVICES, SERVICE_IDS } from "@/constants";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { assetUrl } from "@/utils/assets";
import {
  currentMonth,
  formatDateZh,
  formatShortDate,
  isoDate,
  monthDates,
  yearForMonth
} from "@/utils/date";
import { tierMeta } from "@/utils/coverage";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import BottomSheet from "@/components/BottomSheet.vue";
import HospitalSwitcher from "@/components/HospitalSwitcher.vue";

const route = useRoute();
const router = useRouter();
const booking = useBookingStore();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const step = ref(1);
const hospitalOpen = ref(false);
const expertOpen = ref(false);
const submitting = ref(false);
const agreed = ref(false);
const hospitalId = ref(
  String(route.query.hospitalId || catalog.currentHospital?.id || "")
);
const initialDoctor = catalog.expertById(String(route.query.doctorId || ""));
const service = ref(
  initialDoctor?.services.includes(String(route.query.service))
    ? String(route.query.service)
    : initialDoctor?.services[0] ||
      (SERVICE_IDS.includes(String(route.query.service))
        ? String(route.query.service)
        : "讲座")
);
const selectedExpertId = ref(initialDoctor ? initialDoctor.id : "");
const date = ref("");
const selectedTopicId = ref(String(route.query.topicId || ""));
const lockedMonth = Number(route.query.month) || 0;
const activeMonth = ref(lockedMonth || currentMonth());
const form = reactive({
  activityTheme: "",
  participants: "",
  estimatedPeople: "",
  province: catalog.currentProvince,
  city: catalog.currentCity,
  venueName: "",
  address: "",
  clientNote: ""
});

const hospital = computed(() => catalog.hospitalById(hospitalId.value));
const selectedExpert = computed(() =>
  catalog.expertById(selectedExpertId.value)
);
const eligibleExperts = computed(() =>
  catalog
    .filteredExperts({
      scope: "nearby",
      hospitalId: hospitalId.value,
      service: service.value,
      availability: "all"
    })
    .sort((a, b) => {
      const aDays = dateCount(a);
      const bDays = dateCount(b);
      return Number(bDays > 0) - Number(aDays > 0);
    })
);
const expertDates = computed(() =>
  selectedExpert.value
    ? catalog.availableDatesForExpert(selectedExpert.value.id)
    : []
);
const monthTabs = computed(() => {
  if (lockedMonth) {
    const count = expertDates.value.filter(
      (item) => Number(item.date.slice(5, 7)) === lockedMonth
    ).length;
    return [{ month: lockedMonth, count }];
  }
  const current = currentMonth();
  const counts = {};
  expertDates.value.forEach((item) => {
    const month = Number(item.date.slice(5, 7));
    counts[month] = (counts[month] || 0) + 1;
  });
  return Array.from({ length: 12 }, (_, index) => {
    const month = ((current - 1 + index) % 12) + 1;
    return { month, count: counts[month] || 0 };
  });
});
const monthDateOptions = computed(() => {
  const all = monthDates(
    activeMonth.value,
    yearForMonth(activeMonth.value)
  );
  const available = new Map(
    expertDates.value.map((item) => [item.date, item.remaining])
  );
  return all
    .filter((item) => item >= isoDate(new Date()))
    .map((item) => ({
      date: item,
      day: Number(item.slice(8, 10)),
      week: ["日", "一", "二", "三", "四", "五", "六"][
        new Date(`${item}T00:00:00`).getDay()
      ],
      remaining: available.get(item) || 0
    }));
});
const dateMonth = computed(() =>
  date.value ? Number(date.value.slice(5, 7)) : 0
);
const dateTheme = computed(() =>
  dateMonth.value
    ? catalog.themeFor(hospitalId.value, dateMonth.value)
    : null
);
const availableTopics = computed(() => {
  if (!dateTheme.value || !selectedExpert.value || service.value !== "讲座") {
    return [];
  }
  return dateTheme.value.topics.filter(
    (topic) =>
      topic.active !== false &&
      topic.expertId === selectedExpert.value.id &&
      catalog.themeAvailableInCity(
        dateTheme.value,
        catalog.currentProvince,
        catalog.currentCity,
        topic
      )
  );
});
const selectedTopic = computed(() =>
  availableTopics.value.find((topic) => topic.id === selectedTopicId.value)
);
const serviceLabel = computed(
  () => SERVICES.find((item) => item.id === service.value)?.label || service.value
);

watch(selectedTopic, (topic) => {
  if (topic) form.activityTheme = topic.title;
  else if (
    dateTheme.value?.topics?.some((item) => item.title === form.activityTheme)
  ) {
    form.activityTheme = "";
  }
});

watch([hospitalId, service], () => {
  if (
    selectedExpert.value &&
    (selectedExpert.value.hospitalId !== hospitalId.value ||
      !selectedExpert.value.services.includes(service.value))
  ) {
    selectedExpertId.value = "";
    date.value = "";
    selectedTopicId.value = "";
  }
});

watch(selectedExpertId, () => {
  date.value = "";
  selectedTopicId.value = "";
  form.activityTheme = "";
  if (lockedMonth) {
    activeMonth.value = lockedMonth;
  } else {
    const firstMonth = monthTabs.value.find((item) => item.count > 0);
    if (firstMonth) activeMonth.value = firstMonth.month;
  }
});

function serviceIcon(id) {
  return id === "讲座" ? "sparkles" : id === "健康咨询" ? "shield" : "file";
}

function serviceCount(id) {
  return catalog.filteredExperts({
    scope: "nearby",
    hospitalId: hospitalId.value,
    service: id,
    availability: "bookable"
  }).length;
}

function dateCount(expert) {
  return expert ? catalog.availableDatesForExpert(expert.id).length : 0;
}

function setService(id) {
  service.value = id;
}

function onHospitalSelected(next) {
  hospitalId.value = next.id;
}

function chooseExpert(item) {
  selectedExpertId.value = item.id;
  expertOpen.value = false;
}

function previewExpert(item) {
  expertOpen.value = false;
  router.push({
    path: `/experts/${item.id}`,
    query: { from: "booking" }
  });
}

function selectDate(value) {
  date.value = value;
  if (Number(value.slice(5, 7)) !== activeMonth.value) {
    activeMonth.value = Number(value.slice(5, 7));
  }
  if (!availableTopics.value.some((topic) => topic.id === selectedTopicId.value)) {
    selectedTopicId.value = "";
  }
}

function toggleTopic(topic) {
  selectedTopicId.value =
    selectedTopicId.value === topic.id ? "" : topic.id;
}

function headline(value) {
  return String(value || "").replace(/^[（(][^）)]+[）)]\s*/, "");
}

function validate() {
  const draft = {
    serviceType: service.value,
    hospitalId: hospitalId.value,
    doctorId: selectedExpertId.value,
    date: date.value,
    activityTheme: form.activityTheme,
    participants: form.participants,
    estimatedPeople: form.estimatedPeople,
    province: form.province,
    city: form.city,
    address: form.address
  };
  const message = booking.validateAppointmentDraft(draft);
  if (message) {
    ui.error(message);
    return false;
  }
  if (!selectedExpert.value?.services.includes(service.value)) {
    ui.error("该专家不提供所选服务。");
    return false;
  }
  if (catalog.remainingForDate(selectedExpert.value.id, date.value) <= 0) {
    ui.error("所选日期号源已约满。");
    date.value = "";
    return false;
  }
  return true;
}

function nextStep() {
  if (!validate()) return;
  step.value = 2;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function submit() {
  if (!agreed.value) {
    ui.error("请勾选确认信息。");
    return;
  }
  submitting.value = true;
  const result = booking.createAppointment({
    serviceType: service.value,
    hospitalId: hospitalId.value,
    doctorId: selectedExpertId.value,
    date: date.value,
    activityTheme: form.activityTheme,
    participants: form.participants,
    estimatedPeople: form.estimatedPeople,
    province: form.province,
    city: form.city,
    venueName: form.venueName,
    address: form.address,
    clientNote: form.clientNote,
    topicId: selectedTopic.value?.id || "",
    topicTitle: selectedTopic.value?.title || "",
    themeMonth: selectedTopic.value ? dateMonth.value : null
  });
  submitting.value = false;
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  ui.success("预约已提交，等待医院运营接单");
  router.replace(`/appointments/${result.appointment.id}`);
}
</script>
