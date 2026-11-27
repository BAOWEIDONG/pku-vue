<template>
  <div v-if="expert" class="screen detail-screen expert-detail-screen">
    <div class="detail-topbar">
      <button type="button" class="detail-back" aria-label="返回" @click="goBack">
        <AppIcon name="chevronLeft" :size="24" />
      </button>
      <span>专家详情</span>
      <button type="button" class="detail-back" aria-label="分享" @click="share">
        <AppIcon name="share" :size="20" />
      </button>
    </div>

    <section class="doctor-profile-hero">
      <div class="doctor-profile-hero__bg"></div>
      <div class="doctor-profile-hero__portrait">
        <img
          :src="assetUrl(expert.photoDetail || expert.photoCard || expert.avatar)"
          :alt="expert.name"
        />
      </div>
      <div class="doctor-profile-hero__copy">
        <div class="doctor-profile-hero__tags">
          <span class="tier-tag" :class="`tier-tag--${expert.tier}`">
            {{ tierMeta(expert.tier).short }}
          </span>
          <span class="doctor-status" :class="{ 'is-full': !bookable }">
            <i></i>{{ bookable ? "当前可预约" : "暂无可约日" }}
          </span>
        </div>
        <h1>{{ expert.name }}</h1>
        <p>{{ expert.deptTitle || expert.dept }}</p>
        <strong>{{ expert.hospital }}</strong>
        <div class="doctor-profile-hero__services">
          <span v-for="service in expert.services" :key="service">{{ service }}</span>
        </div>
      </div>
    </section>

    <section class="detail-card section-gutter">
      <div class="detail-card__title">
        <span><AppIcon name="star" :size="18" /> 专业优势</span>
      </div>
      <p class="detail-copy">{{ expert.specialty }}</p>
      <div v-if="expert.intro" class="doctor-intro-block">
        <h3>专家简介 / 履历</h3>
        <p class="detail-copy detail-copy--pre">{{ expert.intro }}</p>
      </div>
      <a
        v-if="expert.profileUrl"
        :href="expert.profileUrl"
        target="_blank"
        rel="noreferrer"
        class="official-link"
      >
        查看官网专家介绍
        <AppIcon name="arrowRight" :size="15" />
      </a>
    </section>

    <section class="detail-card section-gutter">
      <div class="detail-card__title is-row">
        <span><AppIcon name="calendar" :size="18" /> 可预约日期</span>
        <small>{{ tierMeta(expert.tier).leadLabel || `提前 ${expert.leadDays} 天申请` }}</small>
      </div>
      <div v-if="availableDates.length" class="available-date-grid">
        <div v-for="item in availableDates.slice(0, 8)" :key="item.date">
          <strong>{{ formatShortDate(item.date) }}</strong>
          <small>{{ weekOf(item.date) }} · 余 {{ item.remaining }}</small>
        </div>
      </div>
      <div v-else class="inline-empty">
        当前暂无可预约日期。如项目时间紧急，可提交提需由院方协调。
      </div>
      <p class="detail-note">
        号源按整天配置，已预留往返路程；最终活动方案由院方项目负责人确认。
      </p>
    </section>

    <section class="detail-card section-gutter">
      <div class="detail-card__title is-row">
        <span><AppIcon name="sparkles" :size="18" /> 时令讲座课题</span>
        <label class="mini-month-select">
          <select v-model.number="selectedMonth">
            <option v-for="item in monthOptions" :key="item" :value="item">
              {{ item }}月
            </option>
          </select>
          <AppIcon name="chevronDown" :size="13" />
        </label>
      </div>
      <div class="month-theme-mini">
        <strong>{{ selectedMonth }}月 · {{ themeHeadline }}</strong>
        <p>{{ selectedTheme?.focus }}</p>
      </div>
      <div v-if="topics.length" class="topic-detail-list">
        <button
          v-for="topic in topics"
          :key="topic.id"
          type="button"
          class="topic-detail-item"
          @click="openTheme"
        >
          <span>
            <small>{{ topic.dept }} · {{ topic.professionalTitle || expert.deptTitle }}</small>
            <strong>{{ topic.title }}</strong>
            <em>{{ topic.coverage || catalog.topicCities(topic, topic.theme) }}</em>
          </span>
          <AppIcon name="chevronRight" :size="17" />
        </button>
      </div>
      <div v-else class="inline-empty">
        {{ selectedMonth }}月暂无该专家绑定的时令讲座课题，可查看其他月份或直接预约常规讲座。
      </div>
      <RouterLink :to="`/themes/${selectedMonth}`" class="theme-more-link">
        查看 {{ selectedMonth }}月完整时令主题
        <AppIcon name="arrowRight" :size="15" />
      </RouterLink>
    </section>

    <div class="detail-bottom-bar">
      <div>
        <small>{{ expert.services[0] || "健康服务" }}</small>
        <strong>{{ bookable ? "号源可预约" : "可提交提需" }}</strong>
      </div>
      <button
        v-if="bookable"
        type="button"
        class="btn btn--primary"
        @click="bookNow"
      >
        预约该专家
        <AppIcon name="arrowRight" :size="16" />
      </button>
      <RouterLink
        v-else
        to="/demands/new"
        class="btn btn--primary"
      >
        发起提需
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { assetUrl } from "@/utils/assets";
import { copyText } from "@/utils/clipboard";
import { currentMonth, formatShortDate } from "@/utils/date";
import { tierMeta } from "@/utils/coverage";
import AppIcon from "@/components/AppIcon.vue";

const route = useRoute();
const router = useRouter();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const expert = computed(() => catalog.expertById(String(route.params.id)));
const requestedMonth = computed(() => Number(route.query.month) || 0);
const selectedMonth = ref(Number(route.query.month) || currentMonth());
const monthOptions = Array.from({ length: 12 }, (_, index) => index + 1);
const availableDates = computed(() =>
  catalog.availableDatesForExpert(
    expert.value?.id,
    requestedMonth.value ? { month: requestedMonth.value } : {}
  )
);
const bookable = computed(() => availableDates.value.length > 0);
const selectedTheme = computed(() =>
  catalog.themeFor(expert.value?.hospitalId, selectedMonth.value)
);
const themeHeadline = computed(() =>
  String(selectedTheme.value?.season || "").replace(/^[（(][^）)]+[）)]\s*/, "")
);
const topics = computed(() =>
  catalog.topicsForExpert(expert.value, selectedMonth.value)
);

watch(selectedMonth, (value) => {
  if (!requestedMonth.value) return;
  router.replace({
    query: { ...route.query, month: String(value) }
  });
});

function weekOf(date) {
  return ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][
    new Date(`${date}T00:00:00`).getDay()
  ];
}

function goBack() {
  if (window.history.state?.back) router.back();
  else router.replace("/experts");
}

function bookNow() {
  if (!session.isClientLoggedIn) {
    router.push({
      path: "/login",
      query: { redirect: route.fullPath }
    });
    return;
  }
  router.push({
    path: "/booking",
    query: {
      doctorId: expert.value.id,
      service: expert.value.services.includes("讲座")
        ? "讲座"
        : expert.value.services[0],
      hospitalId: expert.value.hospitalId,
      ...(requestedMonth.value ? { month: String(requestedMonth.value) } : {})
    }
  });
}

function openTheme() {
  router.push(`/themes/${selectedMonth.value}`);
}

async function share() {
  const url = window.location.href;
  try {
    if (navigator.share) {
      await navigator.share({
        title: `${expert.value.name} · 名医入企专家`,
        text: `${expert.value.hospital} ${expert.value.deptTitle}`,
        url
      });
      return;
    }
    if (await copyText(url)) ui.success("链接已复制");
    else ui.error("分享未完成，请使用浏览器菜单分享。");
  } catch {
    ui.error("分享未完成，请使用浏览器菜单分享。");
  }
}
</script>
