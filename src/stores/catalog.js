import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { STORAGE_KEYS } from "@/constants";
import { readStorage, writeStorage } from "@/repositories/storage";
import {
  coverageMatches,
  expertCoversCity,
  provinceName,
  cityName,
  supportsService,
  tierMeta,
  unique,
  distanceKm,
  normalizeExclusiveCoverage
} from "@/utils/coverage";
import { addDays, isoDate, startOfDay } from "@/utils/date";
import {
  expertCancelDays,
  expertLeadDays,
  withExpertDayPolicy
} from "@/utils/expert";
import { useBookingStore } from "./booking";
import { useSessionStore } from "./session";
import { isApiMode } from "@/config/runtime";
import { remoteCatalog } from "@/repositories/remote";
import { cityCenterCoordinates } from "@/services/geocode";

function normalizeHospitalList(list) {
  return (Array.isArray(list) ? list : []).map((hospital) => {
    const province = provinceName(hospital.province);
    return {
      ...hospital,
      province,
      city: cityName(hospital.city, province)
    };
  });
}

function normalizePreferenceRegion(preference) {
  const next = { ...preference };
  const province = provinceName(
    next.province || next.city || "北京市"
  );
  next.province = province;
  next.city = cityName(next.city || next.province || province, province);
  next.regionChosen =
    next.regionChosen === true ||
    next.locationStatus === "manual" ||
    next.locationStatus === "located" ||
    (Boolean(next.hospitalId) && next.hospitalId !== "pkuih") ||
    (next.province && next.province !== "北京市") ||
    (next.city && next.city !== "北京市");
  return next;
}

function readonlyWriteResult() {
  const session = useSessionStore();
  if (!session.currentAdmin || session.canEditAdmin) return null;
  return {
    ok: false,
    message: "当前为只读账号，仅可查看，不能新增、编辑或保存。"
  };
}

export const useCatalogStore = defineStore("catalog", () => {
  const experts = ref(
    readStorage(STORAGE_KEYS.experts, []).map(withExpertDayPolicy)
  );
  const hospitals = ref(
    normalizeHospitalList(readStorage(STORAGE_KEYS.hospitals, []))
  );
  const seasonal = ref(readStorage(STORAGE_KEYS.seasonal, []));
  const themes = ref(readStorage(STORAGE_KEYS.themes, []));
  const slots = ref(readStorage(STORAGE_KEYS.slots, {}));
  /** 仅 API 模式：服务端返回的每日剩余可约，避免本地推算失真 */
  const slotRemaining = ref({});
  const preferences = ref(
    normalizePreferenceRegion(
      readStorage(STORAGE_KEYS.preferences, {
        city: "北京市",
        province: "北京市",
        hospitalId: "pkuih",
        adminHospitalId: "",
        adminHospitalScopes: {},
        coords: null,
        locationStatus: "idle",
        regionChosen: false,
        lastPortal: "client"
      })
    )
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
          const city = preferences.value.city;
          const aLocal = a.city === city || a.province === preferences.value.province;
          const bLocal = b.city === city || b.province === preferences.value.province;
          if (aLocal !== bLocal) return aLocal ? -1 : 1;
          return a.name.localeCompare(b.name, "zh-CN");
        }
        if (a.distanceKm == null) return 1;
        if (b.distanceKm == null) return -1;
        return a.distanceKm - b.distanceKm;
      })
  );
  const currentCity = computed(() =>
    cityName(
      preferences.value.city || "北京市",
      preferences.value.province || "北京市"
    )
  );
  const currentProvince = computed(
    () =>
      provinceName(
        preferences.value.province || preferences.value.city || "北京市"
      )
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
    if (data.hospitals?.length) {
      hospitals.value = normalizeHospitalList(data.hospitals);
    }
    if (data.experts?.length) {
      experts.value = data.experts.map(withExpertDayPolicy);
    }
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
    const canonicalProvince = provinceName(province);
    const canonicalCity = cityName(city, canonicalProvince);
    const cityHospitals = hospitalsForCity(canonicalCity);
    const center = cityCenterCoordinates(canonicalCity, canonicalProvince);
    setPreference({
      province: canonicalProvince,
      city: canonicalCity,
      hospitalId: cityHospitals[0]?.id || "",
      coords: center || null,
      locationStatus: "manual",
      regionChosen: true
    });
  }

  function selectHospital(id, source = "manual") {
    const hospital = hospitals.value.find((item) => item.id === id);
    const province = provinceName(
      hospital?.province || preferences.value.province || "北京市"
    );
    setPreference({
      hospitalId: id,
      city: cityName(
        hospital?.city || preferences.value.city || province,
        province
      ),
      province,
      locationStatus: source === "located" ? "located" : "manual",
      regionChosen: true
    });
  }

  function adminScopeFor(key) {
    const scopes = preferences.value.adminHospitalScopes || {};
    return scopes[String(key || "")] || "";
  }

  function setAdminHospitalScope(key, id) {
    const scopes = {
      ...(preferences.value.adminHospitalScopes || {}),
      [String(key || "")]: id || ""
    };
    setPreference({ adminHospitalScopes: scopes });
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
    return coverageMatches(label, province, city);
  }

  function topicsForExpert(
    expert,
    month,
    province = currentProvince.value,
    city = currentCity.value
  ) {
    if (!expert) return [];
    const theme = themeFor(expert.hospitalId, month);
    if (!theme) return [];
    return theme.topics
      .filter(
        (topic) =>
          topic.expertId === expert.id &&
          topic.active !== false &&
          themeAvailableInCity(theme, province, city, topic)
      )
      .map((topic) => ({ ...topic, theme }));
  }

  function availableDatesForExpert(expertId, options = {}) {
    const booking = useBookingStore();
    const expert = expertById(expertId);
    if (!expert) return [];
    const lead = expertLeadDays(expert);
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

  function expertHasOpenSlots(expert, month = 0) {
    if (!expert || expert.published === false) return false;
    return availableDatesForExpert(expert.id, {
      month: Number(month) || undefined
    }).length > 0;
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
    const seasonalMonth = Number(month) || 0;
    return publishedExperts.value
      .filter((expert) => {
        if (scope === "nearby" && hospitalId) {
          if (expert.hospitalId !== hospitalId) return false;
        }
        if (tier !== "all" && expert.tier !== tier) return false;
        if (service !== "all" && !supportsService(expert, service)) return false;
        if (dept !== "all" && expert.dept !== dept) return false;
        /**
         * 时令课题使用课题自己的履约地，不能再次套用专家日常服务属地。
         * 否则课题覆盖当前城市、但专家日常属地不含该城市时会被错误过滤。
         */
        if (!seasonalMonth && !expertCoversCity(expert, province, city)) {
          return false;
        }
        if (seasonalMonth) {
          const topics = topicsForExpert(
            expert,
            seasonalMonth,
            province,
            city
          );
          if (!topics.length) return false;
        }
        if (
          availability === "bookable" &&
          !expertHasOpenSlots(expert, seasonalMonth)
        ) {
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
    const readonly = readonlyWriteResult();
    if (readonly) return readonly;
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
    const readonly = readonlyWriteResult();
    if (readonly) return readonly;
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
    const readonly = readonlyWriteResult();
    if (readonly) return readonly;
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
    const readonly = readonlyWriteResult();
    if (readonly) return null;
    const now = new Date().toISOString();
    const existing = draft.id ? expertById(draft.id) : null;
    const coverageCities = normalizeExclusiveCoverage(
      draft.coverageCities || []
    );
    const normalized = {
      ...existing,
      ...draft,
      id: existing?.id || `doctor-${Date.now()}`,
      no: existing?.no || String(experts.value.length + 1),
      services: Array.isArray(draft.services) ? [...draft.services] : [],
      coverageCities,
      coverageRegions: [...coverageCities],
      coverage:
        coverageCities.length === 1
          ? coverageCities[0]
          : `${coverageCities.length} 个属地`,
      published: draft.published !== false,
      active: draft.published !== false,
      leadDays:
        expertLeadDays(draft),
      cancelDays: Math.min(
        expertLeadDays(draft),
        expertCancelDays(draft)
      ),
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
    const readonly = readonlyWriteResult();
    if (readonly) return null;
    const now = new Date().toISOString();
    const existing = themes.value.find((theme) => theme.id === themeDraft.id);
    const normalizedTopics = (themeDraft.topics || []).map((topic, index) => ({
      ...topic,
      id: topic.id || `topic-${Date.now()}-${index}`,
      coverageLabels: normalizeExclusiveCoverage(
        topic.coverageLabels || (topic.coverage ? [topic.coverage] : [])
      )
    }));
    const normalized = {
      ...existing,
      ...themeDraft,
      id: existing?.id || `theme-${themeDraft.hospitalId}-${themeDraft.month}`,
      topics: normalizedTopics,
      coverageLabels: normalizeExclusiveCoverage(
        themeDraft.coverageLabels ||
          normalizedTopics.flatMap((topic) => topic.coverageLabels || [])
      ),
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
    const readonly = readonlyWriteResult();
    if (readonly) return null;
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
    const readonly = readonlyWriteResult();
    if (readonly) return null;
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
    const province = provinceName(next.province);
    const normalized = {
      ...next,
      province,
      city: cityName(next.city, province)
    };
    const existing = hospitals.value.find((item) => item.id === normalized.id);
    if (existing) {
      hospitals.value = hospitals.value.map((item) =>
        item.id === existing.id ? normalized : item
      );
    } else {
      hospitals.value = [...hospitals.value, normalized];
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
    adminScopeFor,
    nearbyHospitals,
    persist,
    setPreference,
    selectCity,
    selectHospital,
    setAdminHospitalScope,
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
    expertHasOpenSlots,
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
