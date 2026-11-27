<template>
  <div v-if="theme" class="screen theme-detail-screen">
    <div class="detail-topbar is-over-media">
      <button type="button" class="detail-back" aria-label="返回" @click="goBack">
        <AppIcon name="chevronLeft" :size="24" />
      </button>
      <span>{{ month }}月时令主题</span>
      <button type="button" class="detail-back" aria-label="分享" @click="share">
        <AppIcon name="share" :size="20" />
      </button>
    </div>
    <section class="theme-hero">
      <img :src="assetUrl(theme.image)" alt="" />
      <div class="theme-hero__shade"></div>
      <div class="theme-hero__copy">
        <span>{{ hospitalName }} · {{ isCurrentMonth ? "本月主题" : "主题回顾" }}</span>
        <h1>{{ headline }}</h1>
        <p>{{ theme.focus }}</p>
      </div>
    </section>
    <section class="theme-intro section-gutter">
      <div class="theme-intro__meta">
        <span><AppIcon name="hospital" :size="15" /> {{ hospitalName }}</span>
        <span><AppIcon name="sparkles" :size="15" /> {{ month }}月</span>
      </div>
      <p>{{ theme.intro }}</p>
      <div class="theme-info-grid">
        <div>
          <small>重点关注</small>
          <strong>{{ theme.diseases }}</strong>
        </div>
        <div>
          <small>适合行业</small>
          <strong>{{ theme.industries }}</strong>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="section-head">
        <div>
          <span class="eyebrow"><i></i> 本月课题</span>
          <h2>专家讲座清单</h2>
        </div>
        <span>{{ topics.length }} 个可展示课题</span>
      </div>
      <div class="section-gutter">
        <div v-if="!isCurrentMonth" class="theme-view-only">
          <AppIcon name="clock" :size="18" />
          非本月时令主题仅开放查看；如需预约，请选择活动日期所在月份的时令主题。
        </div>
        <div v-if="topics.length" class="theme-topic-list">
          <article v-for="topic in topics" :key="topic.id" class="theme-topic-card">
            <div class="theme-topic-card__head">
              <span>{{ topic.dept }}</span>
              <em>{{ topic.coverageLabels?.join("、") || topic.coverage }}</em>
            </div>
            <h3>{{ topic.title }}</h3>
            <div class="theme-topic-card__doctor">
              <img :src="assetUrl(expertOf(topic)?.photoCard || expertOf(topic)?.avatar)" alt="" />
              <div>
                <strong>{{ expertOf(topic)?.name }}</strong>
                <small>{{ expertOf(topic)?.deptTitle }} · {{ expertOf(topic)?.hospital }}</small>
              </div>
              <button type="button" class="text-link" @click="openDoctor(topic)">
                查看专家
              </button>
            </div>
            <button
              type="button"
              class="btn btn--primary btn--block btn--sm"
              :disabled="!isCurrentMonth || !expertBookable(topic)"
              @click="bookTopic(topic)"
            >
              {{
                !isCurrentMonth
                  ? "非本月仅可查看"
                  : expertBookable(topic)
                    ? "预约此课题"
                    : `该专家 ${month}月暂无可约日`
              }}
            </button>
          </article>
        </div>
        <EmptyState
          v-else
          title="当前城市暂无该主题课题"
          description="该医院本月课题未覆盖当前城市，可切换城市或发起提需。"
          icon="sparkles"
        >
          <RouterLink to="/demands/new" class="btn btn--primary btn--sm">发起提需</RouterLink>
        </EmptyState>
      </div>
    </section>
    <section class="section-gutter">
      <div class="theme-coverage-card">
        <AppIcon name="globe" :size="21" />
        <div>
          <strong>本主题覆盖城市</strong>
          <p>{{ theme.coverageLabels?.join("、") }}</p>
          <small>时令主题的城市覆盖与专家常规讲座履约范围分别维护。</small>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { assetUrl } from "@/utils/assets";
import { copyText } from "@/utils/clipboard";
import { currentMonth as getCurrentMonth } from "@/utils/date";
import AppIcon from "@/components/AppIcon.vue";
import EmptyState from "@/components/EmptyState.vue";

const route = useRoute();
const router = useRouter();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const month = computed(() => Number(route.params.month) || getCurrentMonth());
const theme = computed(() =>
  catalog.themeFor(catalog.currentHospital?.id, month.value)
);
const hospitalName = computed(() => catalog.currentHospital?.name || "");
const isCurrentMonth = computed(() => month.value === getCurrentMonth());
const headline = computed(() =>
  String(theme.value?.season || "").replace(/^[（(][^）)]+[）)]\s*/, "")
);
const topics = computed(() => {
  if (!theme.value) return [];
  return theme.value.topics.filter(
    (topic) =>
      topic.active !== false &&
      catalog.themeAvailableInCity(
        theme.value,
        catalog.currentProvince,
        catalog.currentCity,
        topic
      )
  );
});

function expertOf(topic) {
  return catalog.expertById(topic.expertId);
}

function expertBookable(topic) {
  const expert = expertOf(topic);
  return (
    expert &&
    catalog.availableDatesForExpert(expert.id, { month: month.value }).length >
      0
  );
}

function bookTopic(topic) {
  if (!isCurrentMonth.value) {
    ui.toast("非本月时令主题仅可查看。");
    return;
  }
  const expert = expertOf(topic);
  if (!session.isClientLoggedIn) {
    const redirect = `/booking?doctorId=${expert.id}&service=${encodeURIComponent(
      "讲座"
    )}&topicId=${topic.id}&month=${month.value}`;
    router.push({ path: "/login", query: { redirect } });
    return;
  }
  router.push({
    path: "/booking",
    query: {
      doctorId: expert.id,
      service: "讲座",
      topicId: topic.id,
      month: String(month.value),
      hospitalId: catalog.currentHospital?.id || expert.hospitalId
    }
  });
}

function openDoctor(topic) {
  router.push({
    path: `/experts/${topic.expertId}`,
    query: { month: month.value }
  });
}

function goBack() {
  if (window.history.state?.back) router.back();
  else router.replace("/");
}

async function share() {
  if (await copyText(window.location.href)) {
    ui.success("主题链接已复制");
  } else {
    ui.error("复制失败，请使用浏览器分享。");
  }
}
</script>
