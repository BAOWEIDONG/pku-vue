import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { STORAGE_KEYS } from "@/constants";
import { readStorage, writeStorage } from "@/repositories/storage";
import {
  expertCoversCity,
  supportsService,
  tierMeta,
  unique,
  distanceKm
} from "@/utils/coverage";
import { addDays, isoDate, startOfDay } from "@/utils/date";
import { useBookingStore } from "./booking";
import { isApiMode } from "@/config/runtime";
import { remoteCatalog } from "@/repositories/remote";

export const useCatalogStore = defineStore("catalog", () => {
  const experts = ref(readStorage(STORAGE_KEYS.experts, []));
  const hospitals = ref(readStorage(STORAGE_KEYS.hospitals, []));
  const seasonal = ref(readStorage(STORAGE_KEYS.seasonal, []));
  const themes = ref(readStorage(STORAGE_KEYS.themes, []));
  const slots = ref(readStorage(STORAGE_KEYS.slots, {}));
  /** 仅 API 模式：服务端返回的每日剩余可约，避免本地推算失真 */
  const slotRemaining = ref({});
  const preferences = ref(
    readStorage(STORAGE_KEYS.preferences, {
      city: "北京市",
      province: "北京市",
      hospitalId: "pkuih",
      coords: null,
      locationStatus: "idle",
      lastPortal: "client"
    })
  );

  const publishedExperts = computed(() =>
    experts.value.filter((expert) => expert.published !== false)
  );
  const activeHospitals = computed(() =>
    hospitals.value
      .filter((hospital) => hospital.active !== false)
      .map((hospital) => ({
        ...hospital,
        distanceKm: preferences.value.coords
          ? distanceKm(preferences.value.coords, hospital)
          : null
      }))
      .sort((a, b) => {
        if (a.distanceKm == null && b.distanceKm == null) {
          return a.name.localeCompare(b.name, "zh-CN");
        }
        if (a.distanceKm == null) return 1;
        if (b.distanceKm == null) return -1;
        return a.distanceKm - b.distanceKm;
      })
  );
  const currentCity = computed(
    () => preferences.value.city || "北京市"
  );
  const currentProvince = computed(
    () => preferences.value.province || currentCity.value
  );
  const currentHospital = computed(
    () =>
      activeHospitals.value.find(
        (hospital) => hospital.id === preferences.value.hospitalId
      ) ||
      hospitalsForCity(currentCity.value)[0] ||
      activeHospitals.value[0] ||
      null
  );
  const nearbyHospitals = computed(() => {
    const local = activeHospitals.value.filter(
      (hospital) =>
        hospital.city === currentCity.value ||
        hospital.province === currentProvince.value
    );
    return local.length ? local : activeHospitals.value.slice(0, 3);
  });

  function persist() {
    if (isApiMode()) return;
    writeStorage(STORAGE_KEYS.experts, experts.value);
    writeStorage(STORAGE_KEYS.hospitals, hospitals.value);
    writeStorage(STORAGE_KEYS.seasonal, seasonal.value);
    writeStorage(STORAGE_KEYS.themes, themes.value);
    writeStorage(STORAGE_KEYS.slots, slots.value);
    writeStorage(STORAGE_KEYS.preferences, preferences.value);
  }

  function persistSlots() {
    if (isApiMode()) return;
    writeStorage(STORAGE_KEYS.slots, slots.value);
  }

  /** API 模式启动时从服务端载入目录数据，页面组件不感知差异。 */
  async function hydrateApi() {
    if (!isApiMode()) return { ok: true };
    const result = await remoteCatalog.bootstrap();
    if (!result.ok) return result;
    const data = result.data || {};
    if (data.hospitals?.length) hospitals.value = data.hospitals;
    if (data.experts?.length) experts.value = data.experts;
    if (data.themes?.length) themes.value = data.themes;
    if (data.seasonal?.length) seasonal.value = data.seasonal;
    if (data.slots) slots.value = data.slots;
      slotRemaining.value = data.slotRemaining || {};
    return { ok: true };
  }

  function setPreference(patch) {
    preferences.value = { ...preferences.value, ...patch };
    writeStorage(STORAGE_KEYS.preferences, preferences.value);
  }

  function selectCity(province, city) {
    const cityHospitals = hospitalsForCity(city);
    setPreference({
      province,
      city,
      hospitalId: cityHospitals[0]?.id || ""
    });
  }

  function selectHospital(id) {
    const hospital = hospitals.value.find((item) => item.id === id);
    setPreference({
      hospitalId: id,
      city: hospital?.city || preferences.value.city,
      province: hospital?.province || preferences.value.province
    });
  }

  function hospitalsForCity(city) {
    if (!city) return activeHospitals.value;
    const exact = activeHospitals.value.filter(
      (hospital) => hospital.city === city
    );
    if (exact.length) return exact;
    const province = city.replace(/市$/, "");
    return activeHospitals.value.filter(
      (hospital) =>
        hospital.province.includes(province) ||
        province.includes(hospital.province.replace(/[省市]/g, ""))
    );
  }

  function hospitalById(id) {
    return hospitals.value.find((hospital) => hospital.id === id) || null;
  }

  function expertById(id) {
    return experts.value.find((expert) => expert.id === id) || null;
  }

  function themeFor(hospitalId, month) {
    return (
      themes.value.find(
        (theme) =>
          theme.hospitalId === hospitalId &&
          Number(theme.month) === Number(month) &&
          theme.active !== false
      ) || null
    );
  }

  function themesForHospital(hospitalId) {
    return themes.value
      .filter(
        (theme) =>
          theme.hospitalId === hospitalId && theme.active !== false
      )
      .sort((a, b) => a.month - b.month);
  }

  function topicCities(topic, theme) {
    if (topic?.coverageLabels?.length) return topic.coverageLabels;
    if (topic?.coverage) return [topic.coverage];
    return theme?.coverageLabels || [];
  }

  function themeAvailableInCity(theme, province, city, topic = null) {
    if (!theme) return false;
    const labels = topicCities(topic, theme);
    if (!labels.length) return true;
    return labels.some((label) =>
      requireCoverageCheck(label, province, city)
    );
  }

  function requireCoverageCheck(label, province, city) {
    const p = String(province || "").replace(/[省市]/g, "");
    const c = String(city || "").replace(/[省市]/g, "");
    const text = String(label || "全国");
    if (text.includes("全国")) return true;
    if (text.includes("京外")) return true;
    if (text === "山东省内、省外") return true;
    if (text === "山东省内") return p === "山东";
    if (text === "山东省外") return p !== "山东" && Boolean(p);
    if (text === "山东省") return p === "山东";
    if (text === "北京") return p === "北京";
    if (text === "天津") return p === "天津";
    if (text === "湖南") return p === "湖南";
    if (text === "山西") return p === "山西";
    if (text === "深圳") return c === "深圳";
    return text.includes(p) || p.includes(text) || text.includes(c) || c.includes(text);
  }

  function topicsForExpert(expert, month) {
    if (!expert) return [];
    const theme = themeFor(expert.hospitalId, month);
    if (!theme) return [];
    return theme.topics
      .filter(
        (topic) =>
          topic.expertId === expert.id &&
          topic.active !== false &&
          themeAvailableInCity(theme, currentProvince.value, currentCity.value, topic)
      )
      .map((topic) => ({ ...topic, theme }));
  }

  function availableDatesForExpert(expertId, options = {}) {
    const booking = useBookingStore();
    const expert = expertById(expertId);
    if (!expert) return [];
    const lead = Math.max(1, Number(expert.leadDays) || tierMeta(expert.tier).leadDays);
    const earliest = isoDate(addDays(startOfDay(), lead));
    const targetMonth = Number(options.month) || 0;
    const targetYear = Number(options.year) || 0;
    const remainingMap = slotRemaining.value[expertId];
    return Object.entries(slots.value[expertId] || {})
      .filter(([date, capacity]) => {
        if (date < earliest) return false;
        if (targetMonth && Number(date.slice(5, 7)) !== targetMonth) return false;
        if (targetYear && Number(date.slice(0, 4)) !== targetYear) return false;
        if (remainingMap && remainingMap[date] != null) {
          return Number(remainingMap[date]) > 0;
        }
        return booking.bookedCount(expertId, date) < Number(capacity);
      })
      .map(([date, capacity]) => ({
        date,
        capacity: Number(capacity),
        remaining:
          remainingMap && remainingMap[date] != null
            ? Math.max(0, Number(remainingMap[date]))
            : Math.max(0, Number(capacity) - booking.bookedCount(expertId, date))
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  function remainingForDate(expertId, date) {
    const remote = slotRemaining.value[expertId]?.[date];
    if (remote != null) return Math.max(0, Number(remote));
    const booking = useBookingStore();
    const capacity = Number(slots.value[expertId]?.[date] || 0);
    return Math.max(0, capacity - booking.bookedCount(expertId, date));
  }

  function expertBookable(expert, province = currentProvince.value, city = currentCity.value) {
    if (!expert || expert.published === false) return false;
    if (!expertCoversCity(expert, province, city)) return false;
    return availableDatesForExpert(expert.id).length > 0;
  }

  function filteredExperts(options = {}) {
    const {
      scope = "nearby",
      hospitalId = "",
      tier = "all",
      service = "all",
      dept = "all",
      month = 0,
      availability = "all",
      search = "",
      province = currentProvince.value,
      city = currentCity.value
    } = options;
    const q = String(search || "").trim().toLowerCase();
    return publishedExperts.value
      .filter((expert) => {
        if (scope === "nearby" && hospitalId) {
          if (expert.hospitalId !== hospitalId) return false;
        }
        if (tier !== "all" && expert.tier !== tier) return false;
        if (service !== "all" && !supportsService(expert, service)) return false;
        if (dept !== "all" && expert.dept !== dept) return false;
        if (!expertCoversCity(expert, province, city)) return false;
        if (month) {
          const topics = topicsForExpert(expert, month);
          if (!topics.length) return false;
        }
        if (availability === "bookable" && !expertBookable(expert, province, city)) {
          return false;
        }
        if (q) {
          const text = `${expert.name} ${expert.hospital} ${expert.dept} ${expert.specialty} ${expert.intro}`.toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const tierOrder = { specialist: 0, director: 1, elite: 2 };
        return (
          tierOrder[a.tier] - tierOrder[b.tier] ||
          a.name.localeCompare(b.name, "zh-CN")
        );
      });
  }

  function publishedCounts() {
    const local = nearbyHospitals.value;
    const localIds = new Set(local.map((hospital) => hospital.id));
    const localExperts = publishedExperts.value.filter((expert) =>
      localIds.has(expert.hospitalId)
    );
    return {
      experts: localExperts.length,
      hospitals: local.length,
      services: unique(localExperts.flatMap((expert) => expert.services)).length,
      topics: localExperts.filter((expert) =>
        topicsForExpert(expert, new Date().getMonth() + 1).length
      ).length
    };
  }

  function saveSlotsForExpert(expertId, nextMap) {
    slots.value = {
      ...slots.value,
      [expertId]: { ...nextMap }
    };
    persistSlots();
    if (isApiMode()) {
      return remoteCatalog.saveSlots({ [expertId]: { ...nextMap } });
    }
    return { ok: true };
  }

  function setSlot(expertId, date, capacity) {
    const map = { ...(slots.value[expertId] || {}) };
    if (Number(capacity) > 0) map[date] = Number(capacity);
    else delete map[date];
    return saveSlotsForExpert(expertId, map);
  }

  function batchSlots(expertIds, dates, capacity) {
    const next = { ...slots.value };
    expertIds.forEach((expertId) => {
      const map = { ...(next[expertId] || {}) };
      dates.forEach((date) => {
        if (Number(capacity) > 0) map[date] = Number(capacity);
        else delete map[date];
      });
      next[expertId] = map;
    });
    slots.value = next;
    persistSlots();
    if (isApiMode()) {
      const drafts = Object.fromEntries(
        expertIds.map((expertId) => [
          expertId,
          Object.fromEntries(dates.map((date) => [date, Number(capacity) || 0]))
        ])
      );
      return remoteCatalog.saveSlots(drafts).then((result) => {
        if (!result.ok) return result;
        if (result.data?.slots) slots.value = { ...slots.value, ...result.data.slots };
        if (result.data?.slotRemaining) {
          slotRemaining.value = { ...slotRemaining.value, ...result.data.slotRemaining };
        }
        return { ok: true };
      });
    }
    return { ok: true };
  }

  function saveSlotDrafts(drafts) {
    const next = { ...slots.value };
    Object.entries(drafts || {}).forEach(([expertId, dateMap]) => {
      const map = { ...(next[expertId] || {}) };
      Object.entries(dateMap || {}).forEach(([date, capacity]) => {
        if (Number(capacity) > 0) map[date] = Number(capacity);
        else delete map[date];
      });
      next[expertId] = map;
    });
    slots.value = next;
    persistSlots();
    if (isApiMode()) {
      return remoteCatalog.saveSlots(drafts).then((result) => {
        if (!result.ok) return result;
        if (result.data?.slots) {
          slots.value = { ...slots.value, ...result.data.slots };
        }
        if (result.data?.slotRemaining) {
          slotRemaining.value = {
            ...slotRemaining.value,
            ...result.data.slotRemaining
          };
        }
        return { ok: true, slots: result.data?.slots || null };
      });
    }
    return { ok: true };
  }

  function saveExpert(draft) {
    const now = new Date().toISOString();
    const existing = draft.id ? expertById(draft.id) : null;
    const normalized = {
      ...existing,
      ...draft,
      id: existing?.id || `doctor-${Date.now()}`,
      no: existing?.no || String(experts.value.length + 1),
      services: Array.isArray(draft.services) ? [...draft.services] : [],
      coverageCities: Array.isArray(draft.coverageCities)
        ? [...draft.coverageCities]
        : [],
      coverageRegions: Array.isArray(draft.coverageCities)
        ? [...draft.coverageCities]
        : [],
      coverage:
        draft.coverageCities?.length === 1
          ? draft.coverageCities[0]
          : `${draft.coverageCities?.length || 0} 个属地`,
      published: draft.published !== false,
      active: draft.published !== false,
      leadDays:
        Number(draft.leadDays) || tierMeta(draft.tier || "specialist").leadDays,
      updatedAt: now,
      createdAt: existing?.createdAt || now
    };
    applyExpert(normalized);
    if (isApiMode()) {
      return remoteCatalog.saveExpert(draft).then((result) => {
        if (!result.ok) return null;
        const saved = { ...normalized, ...(result.data.expert || {}) };
        applyExpert(saved);
        return saved;
      });
    }
    persist();
    return normalized;
  }

  function applyExpert(normalized) {
    const existing = experts.value.find((expert) => expert.id === normalized.id);
    if (existing) {
      experts.value = experts.value.map((expert) =>
        expert.id === existing.id ? normalized : expert
      );
    } else {
      experts.value = [normalized, ...experts.value];
      slots.value = {
        ...slots.value,
        [normalized.id]: {}
      };
    }
  }

  function toggleExpertPublished(id) {
    const expert = expertById(id);
    if (!expert) return;
    return saveExpert({ ...expert, published: expert.published === false });
  }

  function saveTheme(themeDraft) {
    const now = new Date().toISOString();
    const existing = themes.value.find((theme) => theme.id === themeDraft.id);
    const normalized = {
      ...existing,
      ...themeDraft,
      id: existing?.id || `theme-${themeDraft.hospitalId}-${themeDraft.month}`,
      topics: (themeDraft.topics || []).map((topic, index) => ({
        ...topic,
        id: topic.id || `topic-${Date.now()}-${index}`,
        coverageLabels: Array.isArray(topic.coverageLabels)
          ? topic.coverageLabels
          : topic.coverage
            ? [topic.coverage]
            : themeDraft.coverageLabels || []
      })),
      coverageLabels: Array.isArray(themeDraft.coverageLabels)
        ? themeDraft.coverageLabels
        : [],
      expertIds: unique(
        (themeDraft.topics || []).map((topic) => topic.expertId)
      ),
      updatedAt: now
    };
    applyTheme(normalized);
    if (isApiMode()) {
      return remoteCatalog.saveTheme(themeDraft).then((result) => {
        if (!result.ok) return null;
        const saved = { ...normalized, ...(result.data.theme || {}) };
        applyTheme(saved);
        return saved;
      });
    }
    persist();
    return normalized;
  }

  function applyTheme(normalized) {
    const existing = themes.value.find((theme) => theme.id === normalized.id);
    if (existing) {
      themes.value = themes.value.map((theme) =>
        theme.id === existing.id ? normalized : theme
      );
    } else {
      themes.value = [...themes.value, normalized];
    }
  }

  function updateHospital(id, patch) {
    hospitals.value = hospitals.value.map((hospital) =>
      hospital.id === id
        ? { ...hospital, ...patch, updatedAt: new Date().toISOString() }
        : hospital
    );
    persist();
    const hospital = hospitals.value.find((item) => item.id === id);
    if (isApiMode() && hospital) {
      return remoteCatalog
        .saveHospital(hospital)
        .then((result) => (result.ok ? hospital : null));
    }
    return hospital || null;
  }

  function saveHospital(draft) {
    const existing = draft.id
      ? hospitals.value.find((item) => item.id === draft.id)
      : null;
    const next = {
      ...existing,
      ...draft,
      id:
        existing?.id ||
        `hospital-${Date.now()}`,
      short: draft.short || draft.name?.slice(0, 8) || "履约医院",
      province: draft.province || existing?.province || "",
      city: draft.city || existing?.city || "",
      region: draft.province || existing?.region || "",
      phone: draft.phone || draft.contactPhone || existing?.phone || "",
      contactPhone:
        draft.contactPhone || draft.phone || existing?.contactPhone || "",
      lat: Number(draft.lat) || 0,
      lng: Number(draft.lng) || 0,
      active: draft.active !== false,
      updatedAt: new Date().toISOString()
    };
    applyHospital(next);
    if (isApiMode()) {
      return remoteCatalog.saveHospital(draft).then((result) => {
        if (!result.ok) return null;
        const saved = { ...next, ...(result.data.hospital || {}) };
        applyHospital(saved);
        return saved;
      });
    }
    persist();
    return next;
  }

  function applyHospital(next) {
    const existing = hospitals.value.find((item) => item.id === next.id);
    if (existing) {
      hospitals.value = hospitals.value.map((item) =>
        item.id === existing.id ? next : item
      );
    } else {
      hospitals.value = [...hospitals.value, next];
    }
  }

  function departments() {
    return unique(publishedExperts.value.map((expert) => expert.dept)).sort(
      (a, b) => a.localeCompare(b, "zh-CN")
    );
  }

  return {
    experts,
    hospitals,
    seasonal,
    themes,
    slots,
    slotRemaining,
    preferences,
    publishedExperts,
    activeHospitals,
    currentCity,
    currentProvince,
    currentHospital,
    nearbyHospitals,
    persist,
    setPreference,
    selectCity,
    selectHospital,
    hospitalsForCity,
    hospitalById,
    expertById,
    themeFor,
    themesForHospital,
    topicCities,
    themeAvailableInCity,
    topicsForExpert,
    availableDatesForExpert,
    remainingForDate,
    expertBookable,
    filteredExperts,
    publishedCounts,
    saveSlotsForExpert,
    setSlot,
    batchSlots,
    saveSlotDrafts,
    hydrateApi,
    saveExpert,
    toggleExpertPublished,
    saveTheme,
    updateHospital,
    saveHospital,
    departments
  };
});
