<template>
  <div class="screen">
    <section class="hero">
      <div class="hero__media">
        <picture>
          <source
            media="(max-width: 480px)"
            :srcset="heroSmallUrl()"
          />
          <source
            media="(max-width: 640px)"
            :srcset="heroMobileUrl()"
          />
          <img
            :src="heroUrl()"
            alt="北京大学国际医院"
            width="960"
            height="411"
            fetchpriority="high"
            decoding="async"
          />
        </picture>
      </div>
      <div class="hero__content">
        <div class="hero-hospital">
          <span class="hero-hospital__pin">
            <AppIcon name="hospital" :size="15" />
          </span>
          <span class="hero-hospital__body">
            <span class="hero-hospital__meta">
              <small>{{ hospitalMeta }}</small>
            </span>
            <span class="hero-hospital__select-wrap">
              <AppSelect
                :model-value="catalog.currentHospital?.id || ''"
                :options="hospitalOptions"
                :placeholder="currentHospitalName"
                title="切换履约医院"
                aria-label="切换履约医院"
                variant="hero"
                @change="selectHospital"
              />
            </span>
          </span>
          <button
            class="hero-hospital__city"
            :class="{ 'is-needed': locationNeedsCity }"
            type="button"
            @click="showCity = true"
          >
            {{ hasManualCity ? "改城市" : "选择城市" }}
          </button>
          <button
            class="hero-hospital__locate"
            type="button"
            aria-label="重新定位"
            title="重新定位"
            @click="locateOnce(true)"
          >
            <AppIcon name="location" :size="15" />
          </button>
        </div>

        <div class="hero__meta-row">
          <span class="hero__kicker"><i></i> 白大褂到企 · 名医入企计划</span>
          <div class="font-scale-switch" role="group" aria-label="字体大小">
            <button
              type="button"
              :class="{ 'is-active': fontMode === 'standard' }"
              :aria-pressed="fontMode === 'standard'"
              @click="setFontMode('standard')"
            >
              标准
            </button>
            <button
              type="button"
              :class="{ 'is-active': fontMode === 'large' }"
              :aria-pressed="fontMode === 'large'"
              @click="setFontMode('large')"
            >
              大字体
            </button>
          </div>
        </div>
        <h1>把医学专家<br /><em>请到企业身边</em></h1>
        <p>
          面向保险公司与企业，提供讲座、健康咨询与 1V1
          报告解读。按医院、科室与时令主题匹配专家，院方项目组全程跟进。
        </p>
        <div class="hero__actions">
          <button class="btn btn--accent" type="button" @click="startBooking">
            发起活动预约
            <AppIcon name="arrowRight" :size="15" />
          </button>
          <RouterLink to="/experts" class="btn btn--glass">浏览专家库</RouterLink>
        </div>
        <div class="hero__metrics">
          <div>
            <strong>{{ metrics.experts }}<span>位</span></strong>
            <small>本院专家</small>
          </div>
          <div>
            <strong>{{ metrics.departments }}<span>个</span></strong>
            <small>覆盖科室</small>
          </div>
          <div>
            <strong>{{ metrics.topics }}<span>个</span></strong>
            <small>本月课题</small>
          </div>
        </div>
      </div>
    </section>

    <SeasonalBanner :hospital-id="catalog.currentHospital?.id" :month="currentMonth" />

    <section class="section">
      <div class="section-head">
        <div>
          <h2>{{ catalog.preferences.hospitalId ? "该院可预约专家" : "就近可预约专家" }}</h2>
          <p>{{ nearbySummary }}</p>
        </div>
        <RouterLink to="/experts" class="text-link">
          全部专家
          <AppIcon name="chevronRight" :size="14" />
        </RouterLink>
      </div>
      <div v-if="nearbyExperts.length" class="expert-mini-list">
        <ExpertMini
          v-for="expert in nearbyExperts"
          :key="expert.id"
          :expert="expert"
        />
      </div>
      <div v-else class="inline-empty">
        该院近期暂无号源，可切换医院查看，或发起提需由院方协调。
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <h2>三级专家资源</h2>
          <p>按活动规格与预约周期匹配</p>
        </div>
      </div>
      <div class="tier-row">
        <button
          v-for="tier in tierCards"
          :key="tier.id"
          class="tier-card"
          :class="`tier-card--${tier.id}`"
          type="button"
          @click="browseTier(tier.id)"
        >
          <span class="tier-card__tag">{{ tier.tag }}</span>
          <strong>{{ tier.short }}</strong>
          <span class="tier-card__count">{{ tier.count }} 位专家</span>
          <small>{{ tier.open }} 位近期可约 · {{ tier.leadDays }} 天预约周期</small>
          <span class="tier-card__arrow">
            <AppIcon name="chevronRight" :size="14" />
          </span>
        </button>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <h2>到企服务类型</h2>
          <p>讲座、健康咨询与 1V1 报告解读</p>
        </div>
      </div>
      <div class="service-grid">
        <button
          v-for="(card, index) in serviceCards"
          :key="card.id"
          class="service-card"
          type="button"
          @click="browseService(card.id)"
        >
          <span class="service-card__num">0{{ index + 1 }}</span>
          <span class="service-card__icon">
            <AppIcon :name="card.icon" :size="19" />
          </span>
          <strong>{{ card.label }}</strong>
          <p>{{ card.desc }}</p>
          <span class="service-card__count">{{ card.count }} 位本院专家可服务</span>
        </button>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <h2>从预约到到企</h2>
          <p>机构与院方双向确认，过程可追踪</p>
        </div>
      </div>
      <div class="flow-card">
        <div v-for="(step, index) in flowSteps" :key="step.title" class="flow-card__step">
          <span>0{{ index + 1 }}</span>
          <div>
            <strong>{{ step.title }}</strong>
            <p>{{ step.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="demand-cta">
      <span class="demand-cta__icon">
        <AppIcon name="sparkles" :size="20" />
      </span>
      <div>
        <strong>没有合适的专家？</strong>
        <p>提交提需单，说明活动主题与人群，医院运营会电话沟通并协助匹配。</p>
      </div>
      <RouterLink to="/demands/new" class="btn btn--primary btn--sm">发起提需</RouterLink>
    </section>

    <p class="source-note">
      专家资料、医院与服务信息参考院方整理表（2026-11-24），仅用于本演示。实际出讲专家、号源与排期以院方最终确认为准。
    </p>
    <section class="hospital-entry-section">
      <RouterLink to="/admin/login" class="hospital-entry">
        <span class="hospital-entry__icon">
          <AppIcon name="shield" :size="19" />
        </span>
        <span class="hospital-entry__copy">
          <strong>院方工作台</strong>
          <small>超级管理员 · 医院运营人员登录</small>
        </span>
        <AppIcon name="arrowRight" :size="16" />
      </RouterLink>
    </section>

    <CityPicker v-model="showCity" @selected="onCitySelected" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { SERVICE_IDS, SERVICES, TIERS, TIER_ORDER } from "@/constants";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { currentMonth as getCurrentMonth } from "@/utils/date";
import { heroMobileUrl, heroSmallUrl, heroUrl } from "@/utils/assets";
import { usePageScroll } from "@/composables/usePageScroll";
import { useFontScale } from "@/composables/useFontScale";
import AppIcon from "@/components/AppIcon.vue";
import ExpertMini from "@/components/ExpertMini.vue";
import SeasonalBanner from "@/components/SeasonalBanner.vue";
import CityPicker from "@/components/CityPicker.vue";
import AppSelect from "@/components/AppSelect.vue";

defineOptions({ name: "HomePage" });
usePageScroll("Home");

const router = useRouter();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const { fontMode, setFontMode } = useFontScale();
const showCity = ref(false);
const currentMonth = computed(() => getCurrentMonth());

const currentHospital = computed(() => catalog.currentHospital);
const currentHospitalName = computed(
  () => currentHospital.value?.name || "请选择医院"
);
const hospitalOptions = computed(() =>
  catalog.activeHospitals.map((hospital) => ({
    value: hospital.id,
    label: hospital.name
  }))
);
const hasManualCity = computed(
  () => catalog.preferences.locationStatus === "manual"
);
const locationNeedsCity = computed(() =>
  ["denied", "error", "unsupported"].includes(catalog.preferences.locationStatus)
);
const hospitalMeta = computed(() => {
  const status = catalog.preferences.locationStatus;
  if (status === "manual") {
    return `手动城市 · ${catalog.currentProvince.replace("市", "")}${
      catalog.currentCity !== catalog.currentProvince
        ? ` / ${catalog.currentCity.replace("市", "")}`
        : ""
    }`;
  }
  if (status === "denied" || status === "error" || status === "unsupported") {
    return "未获取定位 · 选择城市";
  }
  if (status === "locating") return "定位中…";
  if (catalog.preferences.coords && currentHospital.value?.distanceKm != null) {
    const km = currentHospital.value.distanceKm;
    return `按当前位置推荐 · ${km < 1 ? "小于1km" : `${km.toFixed(1)}km`}`;
  }
  if (status === "located") return "按当前位置推荐";
  return "定位后推荐最近医院";
});

const hospitalExperts = computed(() =>
  catalog.publishedExperts.filter(
    (expert) => expert.hospitalId === currentHospital.value?.id
  )
);
const metrics = computed(() => {
  const departments = new Set(
    hospitalExperts.value.map((expert) => expert.dept).filter(Boolean)
  );
  const theme = currentHospital.value
    ? catalog.themeFor(currentHospital.value.id, currentMonth.value)
    : null;
  const topics = (theme?.topics || []).filter(
    (topic) =>
      topic.active !== false &&
      catalog.themeAvailableInCity(
        theme,
        catalog.currentProvince,
        catalog.currentCity,
        topic
      )
  );
  return {
    experts: hospitalExperts.value.length,
    departments: departments.size,
    topics: topics.length
  };
});
const nearbyBookableExperts = computed(() =>
  catalog.filteredExperts({
    scope: "nearby",
    hospitalId: currentHospital.value?.id || "",
    availability: "bookable"
  })
);
const nearbyExperts = computed(() => nearbyBookableExperts.value.slice(0, 4));
const nearbySummary = computed(
  () =>
    `${currentHospital.value?.name || "就近医院"} · ${nearbyBookableExperts.value.length} 位近期可约 · 专业医生优先`
);
const tierCards = computed(() =>
  TIER_ORDER.map((id) => {
    const tier = TIERS[id];
    const all = hospitalExperts.value.filter((expert) => expert.tier === id);
    const open = all.filter((expert) => catalog.expertBookable(expert)).length;
    return {
      id,
      tag: tier.tag,
      short: tier.name.split(" · ")[1] || tier.short,
      count: all.length,
      open,
      leadDays: tier.leadDays
    };
  })
);
const serviceCards = computed(() =>
  SERVICE_IDS.map((id, index) => {
    const service = SERVICES.find((item) => item.id === id);
    const count = hospitalExperts.value.filter((expert) =>
      (expert.services || []).includes(id)
    ).length;
    return {
      ...service,
      icon: ["sparkles", "shield", "file"][index],
      count
    };
  })
);
const flowSteps = [
  { title: "提交预约", desc: "选择服务、专家与日期，填写活动地址与需求。" },
  { title: "院方接单", desc: "医院运营接单后，页面显示具体项目对接人。" },
  { title: "院方方案", desc: "院方填写课题、时间、地点、大纲与项目组。" },
  { title: "机构确认", desc: "机构查看方案，确认无误或提出修改意见。" },
  { title: "活动执行", desc: "双方按最终方案执行，完成后归档。" }
];

function selectHospital(value) {
  catalog.selectHospital(value);
}

function onCitySelected() {
  catalog.setPreference({ locationStatus: "manual" });
  showCity.value = false;
}

function browseTier(tier) {
  router.push({ path: "/experts", query: { tier, scope: "nearby" } });
}

function browseService(service) {
  router.push({ path: "/experts", query: { service, scope: "nearby" } });
}

function startBooking() {
  if (!session.isClientLoggedIn) {
    router.push({ path: "/login", query: { redirect: "/booking" } });
    return;
  }
  router.push("/booking");
}

function locateOnce(force = false) {
  const status = catalog.preferences.locationStatus;
  if (!force && !["idle", "error", "denied", "unsupported"].includes(status)) {
    return;
  }
  if (!navigator.geolocation) {
    catalog.setPreference({ locationStatus: "unsupported" });
    return;
  }
  catalog.setPreference({ locationStatus: "locating" });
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
        catalog.selectHospital(nearest.id, "located");
        ui.success(`已为您推荐附近医院：${nearest.name}`);
      }
    },
    () => {
      catalog.setPreference({ locationStatus: "denied" });
    },
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
  );
}

onMounted(() => {
  window.setTimeout(() => locateOnce(false), 350);
});
</script>
