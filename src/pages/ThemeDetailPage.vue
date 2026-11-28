<template>
  <div v-if="theme" class="route-layer">
    <button class="sheet-backdrop" type="button" aria-label="关闭" @click="goBack"></button>
    <section
      ref="sheetEl"
      class="sheet theme-sheet"
      role="dialog"
      aria-modal="true"
      :aria-label="`${month}月时令主题`"
      @touchstart.passive="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
    >
      <div class="sheet__grabber theme-sheet__grabber"></div>
      <div class="theme-hero">
        <img :src="assetUrl(theme.image)" :alt="headline" width="900" height="560" decoding="async" />
        <div class="theme-hero__shade"></div>
        <div class="theme-hero__top">
          <span><AppIcon name="leaf" :size="13" /> 时令主题 · 讲座</span>
          <div class="theme-hero__top-actions">
            <em v-if="!isActionable" class="theme-readonly-badge">
              <AppIcon name="history" :size="11" />
              非本月主题 · 仅供浏览
            </em>
            <button type="button" aria-label="关闭" @click="goBack">
              <AppIcon name="x" :size="15" />
            </button>
          </div>
        </div>
        <div class="theme-hero__copy">
          <span class="theme-hero__month">
            {{ month }}月<template v-if="seasonalTerm"> · {{ seasonalTerm }}</template>
          </span>
          <h2>{{ headline }}</h2>
          <p>{{ theme.focus }}</p>
        </div>
      </div>

      <div class="sheet__body">
        <div class="theme-sheet__content">
          <div class="theme-intro">
            <span class="theme-kicker">THEME BRIEF</span>
            <p>{{ theme.intro }}</p>
          </div>

          <div class="theme-city-check" :class="availableTopics.length ? 'is-available' : 'is-warning'">
            <span class="theme-city-check__icon"><AppIcon name="mapPin" :size="15" /></span>
            <span class="theme-city-check__copy">
              <small>当前选择城市</small>
              <strong>{{ regionLabel }}</strong>
            </span>
            <em>
              {{
                isActionable
                  ? `${bookableTopics.length}/${topicRows.length} 个课题可约`
                  : `${availableTopics.length}/${topicRows.length} 个课题覆盖本地`
              }}
            </em>
          </div>

          <div class="theme-stats">
            <div><strong>{{ themeExperts.length }}</strong><span>位本院专家</span></div>
            <div><strong>{{ topicRows.length }}</strong><span>个讲座课题</span></div>
            <div><strong>{{ coverageSummary }}</strong><span>主题履约范围</span></div>
          </div>

          <section class="theme-section">
            <div class="theme-section__head">
              <div>
                <small>{{ isCurrentMonth ? "本月关注" : `${month} 月关注` }}</small>
                <h3>时令健康重点</h3>
              </div>
              <span>{{ hospital?.short || hospital?.name }}</span>
            </div>
            <div class="theme-focus-grid">
              <div><span>重点关注</span><p>{{ theme.diseases }}</p></div>
              <div><span>适合行业</span><p>{{ theme.industries }}</p></div>
            </div>
          </section>

          <section class="theme-section">
            <div class="theme-section__head">
              <div>
                <small>Lecture topics</small>
                <h3>{{ isCurrentMonth ? "本月推荐讲座" : "非本月讲座课题" }}</h3>
              </div>
              <span>{{ isActionable ? "点选后统一预约" : "仅作浏览，不可预约" }}</span>
            </div>
            <div class="theme-topic-list">
              <button
                v-for="row in topicRows"
                :key="row.topic.id"
                class="theme-topic-card"
                :class="{
                  'is-focus': selectedTopicId === row.topic.id,
                  'is-unavailable': isActionable && !row.bookable,
                  'is-readonly': !isActionable
                }"
                type="button"
                :disabled="!isActionable"
                @click="toggleTopic(row)"
              >
                <span class="theme-topic-card__dept">{{ row.topic.dept || "综合" }}</span>
                <strong>{{ row.topic.title }}</strong>
                <small>
                  {{
                    row.expert
                      ? `${row.expert.name} · ${row.topic.professionalTitle || row.expert.deptTitle}`
                      : "主讲专家待确认"
                  }}
                </small>
                <em
                  class="theme-topic-card__coverage"
                  :class="{ 'is-unavailable': isActionable && !row.bookable }"
                >
                  <AppIcon name="mapPin" :size="10" />
                  {{ row.coverage }} · {{ row.statusText }}
                </em>
                <i>
                  <AppIcon :name="isActionable ? 'arrowRight' : 'history'" :size="13" />
                </i>
              </button>
              <div v-if="!topicRows.length" class="theme-topic-empty">
                <AppIcon name="leaf" :size="18" />
                <strong>{{ month }} 月暂无已绑定专家的时令课题</strong>
                <p>医院运营配置课题并绑定本院讲座专家后，会在这里展示。</p>
              </div>
            </div>
          </section>

          <section class="theme-section">
            <div class="theme-section__head">
              <div>
                <small>Expert team</small>
                <h3>{{ isCurrentMonth ? "本月绑定专家" : `${month} 月绑定专家` }}</h3>
              </div>
              <button class="theme-text-btn" type="button" @click="filterExperts">
                查看全部 <AppIcon name="chevronRight" :size="12" />
              </button>
            </div>
            <div class="theme-expert-row">
              <button
                v-for="expert in themeExperts.slice(0, 4)"
                :key="expert.id"
                class="theme-expert"
                type="button"
                @click="openDoctor(expert)"
              >
                <img :src="expertThumbUrl(expert)" :alt="expert.name" loading="lazy" decoding="async" />
                <strong>{{ expert.name }}</strong>
                <small>{{ expert.dept }} · {{ expert.deptTitle }}</small>
              </button>
              <div v-if="!themeExperts.length" class="theme-expert-empty">
                当前城市暂无可履约的本月绑定专家
              </div>
            </div>
          </section>

          <section class="theme-section">
            <div class="theme-section__head">
              <div><small>Service cities</small><h3>课题履约城市</h3></div>
              <span>按课题独立匹配</span>
            </div>
            <div class="theme-city-chips">
              <span v-for="label in coverageLabels" :key="label">
                <AppIcon name="mapPin" :size="11" /> {{ label }}
              </span>
              <span v-if="!coverageLabels.length">待院方配置</span>
            </div>
          </section>

          <p class="theme-sheet__note">
            {{ month }} 月课题、绑定专家与覆盖城市由{{ hospital?.name || "院方" }}配置；
            每个课题的履约地独立于专家日常服务范围，最终出讲安排以院方确认为准。
          </p>
        </div>
      </div>

      <div class="theme-sheet__footer" :class="{ 'is-readonly': !isActionable }">
        <button class="theme-filter-btn" type="button" @click="filterExperts">按月筛专家</button>
        <span v-if="!isActionable" class="theme-sheet__readonly-note">
          <AppIcon name="history" :size="15" />
          <span>
            <strong>非本月主题仅供浏览</strong>
            <small>预约请选择 {{ currentMonthValue }} 月时令主题</small>
          </span>
        </span>
        <button
          v-else
          class="btn btn--primary"
          type="button"
          :disabled="Boolean(selectedRow && !selectedRow.available)"
          @click="bookTheme"
        >
          {{
            !selectedRow
              ? "预约本月主题"
              : !selectedRow.available
                ? `当前城市不可约 · ${catalog.currentCity}`
                : selectedRow.bookable
                  ? "预约该主题"
                  : selectedRow.expert
                    ? "专家暂无号源 · 进入预约协调"
                    : "主讲待确认 · 进入预约协调"
          }}
          <AppIcon :name="selectedRow?.bookable ? 'check' : 'arrowRight'" :size="15" />
        </button>
      </div>
    </section>
  </div>

  <div v-else class="empty-state route-empty">
    <span class="empty-state__icon"><AppIcon name="leaf" :size="26" /></span>
    <h3>时令主题不存在</h3>
    <p>该月份主题可能尚未配置，请返回首页重新选择。</p>
    <button class="btn btn--primary btn--sm" type="button" @click="router.replace('/')">
      返回首页
    </button>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useCatalogStore } from "@/stores/catalog";
import { assetUrl } from "@/utils/assets";
import { expertThumbUrl, formatMonthDay } from "@/utils/expert";
import { currentMonth as getCurrentMonth } from "@/utils/date";
import AppIcon from "@/components/AppIcon.vue";

defineOptions({ name: "ThemeDetailPage" });

const route = useRoute();
const router = useRouter();
const catalog = useCatalogStore();
const month = computed(() => Number(route.params.month) || getCurrentMonth());
const currentMonthValue = getCurrentMonth();
const isCurrentMonth = computed(() => month.value === currentMonthValue);
const isActionable = computed(() => isCurrentMonth.value);
const hospitalId = computed(
  () => String(route.query.hospitalId || catalog.currentHospital?.id || "")
);
const hospital = computed(() => catalog.hospitalById(hospitalId.value));
const theme = computed(() => catalog.themeFor(hospitalId.value, month.value));
const selectedTopicId = ref(String(route.query.topicId || ""));
const sheetEl = ref(null);
let touchStartY = 0;
let touchDelta = 0;

const headline = computed(() =>
  String(theme.value?.season || "").replace(/^[（(][^）)]+[）)]\s*/, "")
);
const seasonalTerm = computed(() => {
  const match = String(theme.value?.season || "").match(/^[（(]([^）)]+)[）)]/);
  return match?.[1] || "";
});
const regionLabel = computed(() => {
  const province = catalog.currentProvince || "";
  const city = catalog.currentCity || "";
  return province === city ? city : `${province} ${city}`.trim();
});

const topicRows = computed(() => {
  if (!theme.value) return [];
  return theme.value.topics
    .filter((topic) => topic.active !== false)
    .map((topic) => {
      const expert = topic.expertId ? catalog.expertById(topic.expertId) : null;
      const validExpert =
        expert &&
        expert.hospitalId === hospitalId.value &&
        expert.published !== false &&
        expert.services?.includes("讲座")
          ? expert
          : null;
      const available = catalog.themeAvailableInCity(
        theme.value,
        catalog.currentProvince,
        catalog.currentCity,
        topic
      );
      const dates = validExpert
        ? catalog.availableDatesForExpert(validExpert.id, { month: month.value })
        : [];
      const bookable =
        isCurrentMonth.value &&
        available &&
        Boolean(validExpert) &&
        dates.length > 0;
      const coverage = catalog.topicCities(topic, theme.value).join(" / ") || "待配置";
      let statusText = "";
      if (!isCurrentMonth.value) {
        statusText = available ? "覆盖当前城市" : "不在当前城市履约";
      } else if (!available) {
        statusText = "当前城市不可约";
      } else if (!validExpert) {
        statusText = "主讲专家待确认";
      } else if (!dates.length) {
        statusText = `${month.value} 月专家暂无号源`;
      } else {
        statusText = `当前城市可约 · 最近 ${formatMonthDay(dates[0].date)}`;
      }
      return {
        topic,
        expert: validExpert,
        available,
        bookable,
        coverage,
        next: dates[0]?.date || "",
        statusText
      };
    });
});
const availableTopics = computed(() =>
  topicRows.value.filter((row) => row.available)
);
const bookableTopics = computed(() =>
  topicRows.value.filter((row) => row.bookable)
);
const selectedRow = computed(() =>
  topicRows.value.find((row) => row.topic.id === selectedTopicId.value)
);
const coverageLabels = computed(() => [
  ...new Set(
    topicRows.value
      .flatMap((row) => catalog.topicCities(row.topic, theme.value))
      .filter(Boolean)
  )
]);
const coverageSummary = computed(() => {
  if (!coverageLabels.value.length) return "待配置";
  return coverageLabels.value.length === 1
    ? coverageLabels.value[0]
    : `${coverageLabels.value.length} 类`;
});
const themeExperts = computed(() => {
  if (!theme.value) return [];
  const ids = new Set([
    ...(theme.value.expertIds || []),
    ...theme.value.topics.map((topic) => topic.expertId).filter(Boolean)
  ]);
  return [...ids]
    .map((id) => catalog.expertById(id))
    .filter(
      (expert) =>
        expert &&
        expert.hospitalId === hospitalId.value &&
        expert.published !== false &&
        expert.services?.includes("讲座") &&
        topicRows.value.some(
          (row) => row.expert?.id === expert.id && row.available
        )
    );
});

function toggleTopic(row) {
  if (!isCurrentMonth.value) return;
  selectedTopicId.value =
    selectedTopicId.value === row.topic.id ? "" : row.topic.id;
}

function openDoctor(expert) {
  router.push({
    path: `/experts/${expert.id}`,
    query: { month: month.value }
  });
}

function filterExperts() {
  router.push({
    path: "/experts",
    query: {
      month: month.value,
      hospitalId: hospitalId.value,
      all: "1"
    }
  });
}

function bookTheme() {
  if (!isCurrentMonth.value) return;
  const row = selectedRow.value;
  if (row && !row.available) return;
  router.push({
    path: "/booking",
    query: {
      service: "讲座",
      month: month.value,
      hospitalId: hospitalId.value,
      ...(row?.expert ? { doctorId: row.expert.id } : {}),
      ...(row?.topic ? { topicId: row.topic.id } : {})
    }
  });
}

function goBack() {
  if (window.history.state?.back) router.back();
  else router.replace("/");
}

function onTouchStart(event) {
  const point = event.touches?.[0];
  if (!point) return;
  touchStartY = point.clientY;
  touchDelta = 0;
}

function onTouchMove(event) {
  if (!sheetEl.value) return;
  const body = sheetEl.value.querySelector(".sheet__body");
  if (body?.scrollTop > 0) return;
  const point = event.touches?.[0];
  if (!point) return;
  touchDelta = Math.max(0, point.clientY - touchStartY);
  if (touchDelta > 0) {
    sheetEl.value.style.transform = `translateY(${touchDelta}px)`;
    sheetEl.value.style.transition = "none";
  }
}

function onTouchEnd() {
  if (!sheetEl.value) return;
  const shouldClose = touchDelta > 100;
  sheetEl.value.style.transform = "";
  sheetEl.value.style.transition = "";
  touchDelta = 0;
  if (shouldClose) goBack();
}
</script>

<style scoped>
.route-layer {
  position: relative;
  min-height: 100dvh;
}

.sheet-backdrop {
  border: 0;
  background: rgba(5, 15, 38, 0.5);
}

.theme-sheet .theme-hero {
  min-height: 0;
  height: 232px;
  padding-top: 0;
}

.theme-sheet .theme-hero__copy {
  right: 16px;
  bottom: 18px;
  left: 16px;
}

.theme-sheet .theme-hero__copy h2 {
  margin: 8px 0 0;
  font-size: 24px;
  font-weight: 820;
  line-height: 1.18;
}

.theme-sheet .theme-hero__copy p {
  overflow: hidden;
  margin: 5px 0 0;
  color: rgba(255, 255, 255, 0.72);
  font-size: 9px;
  line-height: 1.5;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.theme-sheet .theme-intro {
  margin-top: 0;
  padding: 14px;
  border-radius: 18px;
}

.route-empty {
  padding-top: calc(120px + var(--safe-top));
}
</style>
