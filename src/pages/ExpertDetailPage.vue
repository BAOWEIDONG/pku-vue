<template>
  <div v-if="expert" class="route-layer">
    <button class="sheet-backdrop" type="button" aria-label="关闭" @click="goBack"></button>
    <section class="sheet doctor-sheet" role="dialog" aria-modal="true" :aria-label="`${expert.name}专家详情`">
      <div class="sheet__grabber doctor-hero__grabber"></div>
      <header class="doctor-hero">
        <div class="doctor-hero__bg"></div>
        <div class="doctor-hero__top">
          <span class="tier-tag" :class="`tier-tag--${expert.tier}`">
            {{ tierLongLabel }}
          </span>
          <button class="doctor-hero__close" type="button" aria-label="关闭" @click="goBack">
            <AppIcon name="x" :size="15" />
          </button>
        </div>
        <div class="doctor-hero__person">
          <img
            :src="expertDetailPhotoUrl(expert)"
            :alt="expert.name"
            width="100"
            height="124"
            fetchpriority="high"
            decoding="async"
            @error="onDetailPhotoError"
          />
          <div>
            <h1>{{ expert.name }}</h1>
            <p>{{ expert.deptTitle || expert.dept }}</p>
            <span>{{ expert.hospital }}</span>
          </div>
        </div>
        <div class="doctor-hero__meta">
          <span><AppIcon name="clock" :size="12" />提前 {{ expert.leadDays }} 天申请</span>
          <span><AppIcon name="shield" :size="12" />取消提前 {{ expert.cancelDays }} 天</span>
          <span><AppIcon name="mapPin" :size="12" />{{ coverageLabel }}</span>
          <span class="doctor-hero__avail" :class="canBook ? 'is-open' : 'is-full'">
            {{
              isNonCurrentTheme
                ? "非本月主题 · 仅供浏览"
                : bookable
                  ? `最近可约 ${formatMonthDay(nextDate)}`
                  : lockedMonth
                    ? "本月暂无可约档期"
                    : "暂无可约档期"
            }}
          </span>
        </div>
      </header>

      <div class="sheet__body">
        <div class="doctor-sheet__content">
          <span class="doctor-services__label">可服务类型</span>
          <div class="doctor-services">
            <span v-for="item in serviceItems" :key="item.id">
              <AppIcon :name="item.icon" :size="13" />
              {{ item.label }}
            </span>
          </div>
          <p class="doctor-services__note">
            仅展示该专家实际可提供的服务类型；发起预约时必须选择对应专家，暂无合适专家可发起提需。
          </p>

          <div class="fact-grid">
            <div><small>履约机构</small><strong>{{ expert.hospital }}</strong></div>
            <div><small>科室 / 任职</small><strong>{{ expert.deptTitle || "待补充" }}</strong></div>
            <div><small>科室方向</small><strong>{{ expert.dept || "待补充" }}</strong></div>
            <div><small>履约城市</small><strong>{{ coverageLabel }}</strong></div>
          </div>

          <section class="detail-section">
            <h3><AppIcon name="star" :size="14" /> 擅长方向</h3>
            <p>{{ expert.specialty || "以院方最终确认的专家资料为准。" }}</p>
          </section>

          <section class="detail-section">
            <h3><AppIcon name="user" :size="14" /> 专家简介</h3>
            <div class="doctor-intro">{{ expert.intro || "专家简介请以院方最终确认资料为准。" }}</div>
          </section>

          <section class="detail-section season-detail">
            <div class="season-detail__head">
              <h3><AppIcon name="leaf" :size="14" /> 时令主题讲座</h3>
              <span>{{ selectedMonth }}月 · {{ topics.length ? "院方配置课题" : "本月暂无课题" }}</span>
            </div>
            <div v-if="lockedMonth" class="season-detail__lock">
              <AppIcon name="leaf" :size="12" />
              <span>当前从 {{ lockedMonth }} 月时令主题进入，仅展示该月课题与该月号源</span>
            </div>
            <div v-else class="month-tabs">
              <button
                v-for="month in months"
                :key="month"
                type="button"
                :class="{ 'is-active': selectedMonth === month, 'has-match': matchedMonths.has(month) }"
                @click="selectedMonth = month"
              >
                {{ month }}月
              </button>
            </div>
            <div class="season-detail__summary">
              <strong>{{ headline(selectedTheme?.season) }}</strong>
              <p>{{ selectedTheme?.focus || "该月份暂无时令主题说明。" }}</p>
            </div>
            <div class="theme-list">
              <button
                v-for="topic in topics"
                :key="topic.id"
                class="theme-item is-matched"
                type="button"
                @click="openTheme(topic)"
              >
                <span>{{ topic.dept }} · {{ selectedMonth }}月</span>
                <strong>{{ topic.title }}</strong>
                <small>
                  {{ expert.hospital }} · {{ topic.professionalTitle || expert.deptTitle }} ·
                  {{ topicCoverage(topic) }}
                </small>
                <i>查看主题</i>
              </button>
              <div v-if="!topics.length" class="theme-empty">
                <AppIcon name="leaf" :size="15" />
                {{ selectedMonth }} 月未给该专家绑定讲座课题，可切换月份查看。
              </div>
            </div>
            <p class="season-detail__note">
              仅展示本院月度主题中绑定到该专家的课题；课题、时令内容与覆盖城市均由医院运营维护。
            </p>
          </section>

          <a
            v-if="expert.profileUrl"
            class="source-row source-row--link"
            :href="expert.profileUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            查看医院官网资料
            <AppIcon name="arrowUpRight" :size="12" />
          </a>
          <p v-else class="source-row">该专家为院方内部配置资源，官网暂未收录公开页面。</p>
        </div>
      </div>

      <footer class="sheet__footer">
        <button class="btn btn--ghost" type="button" @click="goBack">返回</button>
        <button
          class="btn btn--primary"
          type="button"
          :disabled="!canBook && !canRequestDemand"
          @click="bookNow"
        >
          {{
            isNonCurrentTheme
              ? "非本月主题 · 仅供浏览"
              : bookable
                ? "预约该专家"
                : canRequestDemand
                  ? "本月暂无号源 · 发起提需"
                  : "暂无可约档期"
          }}
          <AppIcon name="arrowRight" :size="15" />
        </button>
      </footer>
    </section>
  </div>
  <div v-else class="empty-state route-empty">
    <span class="empty-state__icon"><AppIcon name="users" :size="26" /></span>
    <h3>专家信息不存在</h3>
    <p>该专家可能已下架，请返回专家库重新选择。</p>
    <button class="btn btn--primary btn--sm" type="button" @click="router.replace('/experts')">
      返回专家库
    </button>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { SERVICES } from "@/constants";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { currentMonth } from "@/utils/date";
import { tierMeta } from "@/utils/coverage";
import {
  expertAvatarUrl,
  expertDetailPhotoUrl,
  formatMonthDay
} from "@/utils/expert";
import { assetUrl } from "@/utils/assets";
import AppIcon from "@/components/AppIcon.vue";

defineOptions({ name: "ExpertDetailPage" });

const route = useRoute();
const router = useRouter();
const catalog = useCatalogStore();
const session = useSessionStore();
const expert = computed(() => catalog.expertById(String(route.params.id)));
const lockedMonth = computed(() => Number(route.query.month) || 0);
const currentMonthValue = currentMonth();
const selectedMonth = ref(lockedMonth.value || currentMonthValue);
const months = Array.from({ length: 12 }, (_, index) => index + 1);

function onDetailPhotoError(event) {
  const fallback = expert.value?.photoDetail
    ? assetUrl(expert.value.photoDetail)
    : expertAvatarUrl(expert.value);
  if (event.target && event.target.src !== fallback) {
    event.target.src = fallback;
  }
}

const tier = computed(() => tierMeta(expert.value?.tier));
const tierLongLabel = computed(
  () => tier.value.name.split("·").pop()?.trim() || tier.value.short
);
const selectedTheme = computed(() =>
  catalog.themeFor(expert.value?.hospitalId, selectedMonth.value)
);
const topics = computed(() =>
  expert.value ? catalog.topicsForExpert(expert.value, selectedMonth.value) : []
);
const dates = computed(() =>
  expert.value
    ? catalog.availableDatesForExpert(expert.value.id, {
        month: lockedMonth.value || undefined
      })
    : []
);
const bookable = computed(() => dates.value.length > 0);
const isNonCurrentTheme = computed(
  () =>
    Boolean(lockedMonth.value) && lockedMonth.value !== currentMonthValue
);
const canBook = computed(() => bookable.value && !isNonCurrentTheme.value);
const canRequestDemand = computed(
  () =>
    Boolean(lockedMonth.value) &&
    lockedMonth.value === currentMonthValue &&
    !bookable.value
);
const nextDate = computed(() => dates.value[0]?.date || "");
const coverageLabel = computed(() => {
  const labels = Array.isArray(expert.value?.coverageCities)
    ? expert.value.coverageCities
    : [expert.value?.coverage].filter(Boolean);
  return labels.length ? labels.join(" / ") : "待配置";
});
const serviceItems = computed(() =>
  SERVICES.filter((item) => expert.value?.services?.includes(item.id)).map(
    (item) => ({
      ...item,
      icon:
        item.id === "讲座"
          ? "message"
          : item.id === "健康咨询"
            ? "stethoscope"
            : "users"
    })
  )
);
const matchedMonths = computed(() => {
  const result = new Set();
  if (!expert.value) return result;
  months.forEach((month) => {
    if (catalog.topicsForExpert(expert.value, month).length) {
      result.add(month);
    }
  });
  return result;
});

watch(lockedMonth, (value) => {
  if (value) selectedMonth.value = value;
});

function headline(value) {
  return String(value || "").replace(/^[（(][^）)]+[）)]\s*/, "");
}

function topicCoverage(topic) {
  return catalog.topicCities(topic, topic.theme).join(" / ") || "待配置";
}

function goBack() {
  if (window.history.state?.back) router.back();
  else router.replace("/experts");
}

function openTheme(topic) {
  router.push({
    path: `/themes/${selectedMonth.value}`,
    query: {
      hospitalId: expert.value.hospitalId,
      topicId: topic.id
    }
  });
}

function bookNow() {
  if (isNonCurrentTheme.value) return;
  if (!session.isClientLoggedIn) {
    router.push({
      path: "/login",
      query: { redirect: route.fullPath }
    });
    return;
  }
  if (!bookable.value) {
    router.push({
      path: "/demands/new",
      query: {
        service: "讲座",
        hospitalId: expert.value.hospitalId
      }
    });
    return;
  }
  const requestedService = String(route.query.service || "");
  const service =
    lockedMonth.value
      ? "讲座"
      : expert.value.services.includes(requestedService)
        ? requestedService
        : expert.value.services[0];
  router.push({
    path: "/booking",
    query: {
      doctorId: expert.value.id,
      service,
      hospitalId: expert.value.hospitalId,
      ...(lockedMonth.value ? { month: lockedMonth.value } : {})
    }
  });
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

.route-empty {
  padding-top: calc(120px + var(--safe-top));
}
</style>
