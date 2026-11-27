<template>
  <div class="screen home-screen">
    <section class="hero vue-home-hero">
      <img class="hero__media" :src="heroUrl()" alt="北京大学国际医院" />
      <div class="vue-home-hero__scrim"></div>
      <div class="vue-home-hero__content">
        <div class="home-hospital">
          <button type="button" class="home-hospital__main" @click="showHospital = true">
            <span class="home-hospital__pin">
              <AppIcon name="location" :size="19" />
            </span>
            <span>
              <small>
                {{
                  distanceLabel
                    ? `距您 ${distanceLabel} · 附近优先`
                    : "当前履约医院 · 附近优先"
                }}
              </small>
              <strong>{{ catalog.currentHospital?.name || "请选择医院" }}</strong>
            </span>
            <AppIcon name="chevronDown" :size="17" />
          </button>
          <button type="button" class="home-hospital__city" @click="showCity = true">
            {{ catalog.currentCity.replace("市", "") }}
            <AppIcon name="chevronDown" :size="13" />
          </button>
        </div>
        <div class="vue-home-hero__copy">
          <span class="hero-kicker"><i></i> 白大褂到企 · 名医入企计划</span>
          <h1>把医学专家<br /><em>请到企业身边</em></h1>
          <p>
            面向保险公司与企业，提供健康讲座、健康咨询与 1V1
            报告解读。按医院、科室和时令主题精准匹配专家，院方项目组全程跟进。
          </p>
          <div class="hero-actions">
            <button type="button" class="btn btn--accent" @click="startBooking">
              发起活动预约
              <AppIcon name="arrowRight" :size="16" />
            </button>
            <RouterLink to="/experts" class="btn btn--glass">浏览专家库</RouterLink>
          </div>
        </div>
        <div class="vue-home-metrics">
          <div><strong>{{ stats.experts }}<small>位</small></strong><span>本院在库专家</span></div>
          <div><strong>{{ stats.departments }}<small>个</small></strong><span>覆盖科室方向</span></div>
          <div><strong>{{ stats.topics }}<small>个</small></strong><span>本月时令课题</span></div>
        </div>
      </div>
    </section>

    <div class="home-scope-row">
      <div class="segmented segmented--scope">
        <button
          type="button"
          :class="{ 'is-active': scope === 'nearby' }"
          @click="scope = 'nearby'"
        >
          本院可约
          <span>{{ nearbyCount }}</span>
        </button>
        <button
          type="button"
          :class="{ 'is-active': scope === 'all' }"
          @click="scope = 'all'"
        >
          全部地区可约
          <span>{{ allCount }}</span>
        </button>
      </div>
      <RouterLink to="/experts" class="text-link">
        全部专家
        <AppIcon name="chevronRight" :size="14" />
      </RouterLink>
    </div>

    <section class="section home-services">
      <div class="section-head">
        <div>
          <span class="eyebrow"><i></i> 到企服务</span>
          <h2>三类服务，按需预约</h2>
        </div>
        <RouterLink to="/demands/new" class="text-link">没有合适资源？提需</RouterLink>
      </div>
      <div class="service-card-grid">
        <button
          v-for="item in serviceCards"
          :key="item.id"
          type="button"
          class="service-card"
          :class="`is-${item.tone}`"
          @click="browseService(item.id)"
        >
          <span class="service-card__icon">
            <AppIcon :name="item.icon" :size="22" />
          </span>
          <strong>{{ item.label }}</strong>
          <small>{{ item.desc }}</small>
          <em>{{ item.count }} 位可约</em>
        </button>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <span class="eyebrow"><i></i> 专家梯队</span>
          <h2>按项目规格选择专家</h2>
        </div>
        <span>点击查看全部</span>
      </div>
      <div class="tier-rail no-edge-clip">
        <button
          v-for="tier in tierCards"
          :key="tier.id"
          type="button"
          class="tier-card"
          :class="`is-${tier.id}`"
          @click="browseTier(tier.id)"
        >
          <span class="tier-card__top">
            <i :class="`tier-dot tier-dot--${tier.id}`">{{ tier.short }}</i>
            <em>{{ tier.count }} 位</em>
          </span>
          <strong>{{ tier.title }}</strong>
          <p>{{ tier.desc }}</p>
          <small>{{ tier.lead }}</small>
        </button>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <span class="eyebrow"><i></i> 时令健康主题</span>
          <h2>{{ currentMonth }}月专家讲堂</h2>
        </div>
        <RouterLink :to="`/themes/${currentMonth}`" class="text-link">
          查看主题
          <AppIcon name="chevronRight" :size="14" />
        </RouterLink>
      </div>
      <div class="section-gutter">
        <SeasonalBanner :month="currentMonth" />
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <span class="eyebrow"><i></i> 推荐专家</span>
          <h2>{{ scope === "nearby" ? "本院可预约专家" : "当前城市可履约专家" }}</h2>
        </div>
        <RouterLink to="/experts" class="text-link">
          查看全部
          <AppIcon name="chevronRight" :size="14" />
        </RouterLink>
      </div>
      <div v-if="homeExperts.length" class="expert-stack section-gutter">
        <ExpertCard
          v-for="expert in homeExperts"
          :key="expert.id"
          :expert="expert"
        />
      </div>
      <div v-else class="section-gutter">
        <EmptyState
          title="当前条件下暂无专家"
          description="可以切换医院或城市，也可以提交提需由院方协调资源。"
        >
          <RouterLink to="/demands/new" class="btn btn--primary btn--sm">
            发起提需
          </RouterLink>
        </EmptyState>
      </div>
    </section>

    <section class="value-grid section-gutter">
      <div>
        <AppIcon name="shield" :size="21" />
        <strong>院方直连</strong>
        <small>接单后展示项目负责人</small>
      </div>
      <div>
        <AppIcon name="calendar" :size="21" />
        <strong>真实号源</strong>
        <small>按专家与整天日期配置</small>
      </div>
      <div>
        <AppIcon name="file" :size="21" />
        <strong>方案留痕</strong>
        <small>确认、修改与推送可追踪</small>
      </div>
    </section>

    <footer class="home-footer">
      <div>
        <img :src="logoUrl()" alt="北京大学国际医院" />
        <p>北京大学国际医院 · 名医入企项目组</p>
      </div>
      <RouterLink to="/admin/login" class="home-footer__admin">
        院方工作台
        <AppIcon name="chevronRight" :size="14" />
      </RouterLink>
      <small>本页面用于企业健康服务预约演示</small>
    </footer>

    <HospitalSwitcher v-model="showHospital" />
    <CityPicker v-model="showCity" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { SERVICE_IDS, SERVICES, TIERS } from "@/constants";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { currentMonth as getCurrentMonth } from "@/utils/date";
import { heroUrl, logoUrl } from "@/utils/assets";
import { unique } from "@/utils/coverage";
import AppIcon from "@/components/AppIcon.vue";
import ExpertCard from "@/components/ExpertCard.vue";
import SeasonalBanner from "@/components/SeasonalBanner.vue";
import HospitalSwitcher from "@/components/HospitalSwitcher.vue";
import CityPicker from "@/components/CityPicker.vue";
import EmptyState from "@/components/EmptyState.vue";

defineOptions({ name: "HomePage" });

const router = useRouter();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const showHospital = ref(false);
const showCity = ref(false);
const scope = ref("nearby");
const currentMonth = computed(() => getCurrentMonth());

const baseExperts = computed(() =>
  catalog.filteredExperts({
    scope: scope.value,
    hospitalId: catalog.currentHospital?.id || "",
    availability: "all"
  })
);
const nearbyCount = computed(
  () =>
    catalog.filteredExperts({
      scope: "nearby",
      hospitalId: catalog.currentHospital?.id || "",
      availability: "bookable"
    }).length
);
const allCount = computed(
  () => catalog.filteredExperts({ scope: "all", availability: "bookable" }).length
);
const homeExperts = computed(() => baseExperts.value.slice(0, 6));
const stats = computed(() => {
  const experts =
    scope.value === "nearby"
      ? catalog.publishedExperts.filter(
          (expert) => expert.hospitalId === catalog.currentHospital?.id
        )
      : catalog.publishedExperts.filter((expert) =>
          catalog.activeHospitals.some(
            (hospital) => hospital.id === expert.hospitalId
          )
        );
  return {
    experts: experts.length,
    departments: unique(experts.map((expert) => expert.dept)).length,
    topics: experts.filter(
      (expert) => catalog.topicsForExpert(expert, currentMonth.value).length
    ).length
  };
});
const distanceLabel = computed(() => {
  const value = catalog.currentHospital?.distanceKm;
  if (value == null) return "";
  return value < 1 ? "小于 1km" : `${value.toFixed(1)}km`;
});
const serviceCards = computed(() =>
  SERVICE_IDS.map((id, index) => {
    const meta = SERVICES.find((item) => item.id === id);
    return {
      ...meta,
      icon: ["sparkles", "shield", "file"][index],
      tone: ["blue", "green", "orange"][index],
      count: catalog.filteredExperts({
        scope: scope.value,
        hospitalId: catalog.currentHospital?.id || "",
        service: id,
        availability: "bookable"
      }).length
    };
  })
);
const tierCards = computed(() =>
  ["specialist", "director", "elite"].map((id) => {
    const meta = TIERS[id];
    const items = catalog.filteredExperts({
      scope: scope.value,
      hospitalId: catalog.currentHospital?.id || "",
      tier: id
    });
    return {
      id,
      short: meta.short,
      title: meta.short === "专业" ? "专业医生" : meta.short === "主任" ? "主任专家" : "大咖医生",
      desc:
        id === "specialist"
          ? "科室骨干，快速响应日常健康课堂"
          : id === "director"
            ? "院长与知名专家，适合专题讲堂"
            : "国家级学会领军，适合高规格活动",
      lead: `提前 ${meta.leadDays} 天申请`,
      count: items.length
    };
  })
);

function browseTier(tier) {
  router.push({ path: "/experts", query: { tier, scope: scope.value } });
}

function browseService(service) {
  router.push({ path: "/experts", query: { service, scope: scope.value } });
}

function startBooking() {
  if (!session.isClientLoggedIn) {
    router.push({ path: "/login", query: { redirect: "/booking" } });
    return;
  }
  router.push("/booking");
}

function locateOnce() {
  if (catalog.preferences.locationStatus !== "idle") return;
  if (!navigator.geolocation) {
    catalog.setPreference({ locationStatus: "unsupported" });
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const coords = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy
      };
      catalog.setPreference({ coords, locationStatus: "located" });
      const nearest = catalog.activeHospitals[0];
      if (nearest) {
        catalog.selectHospital(nearest.id);
        ui.success(`已为您推荐附近医院：${nearest.name}`);
      }
    },
    () => {
      catalog.setPreference({ locationStatus: "denied" });
    },
    { enableHighAccuracy: true, timeout: 7000, maximumAge: 600000 }
  );
}

onMounted(() => {
  window.setTimeout(locateOnce, 300);
});
</script>
