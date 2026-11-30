import expertsRaw from "./experts.json";
import hospitalsRaw from "./hospitals.json";
import seasonalRaw from "./seasonal.json";
import themeMatchesRaw from "./theme-matches.json";
import chinaCitiesRaw from "./china-cities.json";
import {
  DEFAULT_ADMIN_ACCOUNTS,
  DEFAULT_INSTITUTION_ACCOUNTS,
  DEFAULT_ORGANIZATIONS,
  DEFAULT_PLAN_TEMPLATES,
  DEMO_PROFILE,
  POSTER_SEEDS,
  SEASON_IMAGES
} from "@/constants";
import { addDays, isoDate, startOfDay, uid } from "@/utils/date";
import {
  normalizeCoverageCities,
  provinceName,
  cityName,
  unique
} from "@/utils/coverage";
import {
  expertLeadDays,
  withExpertDayPolicy
} from "@/utils/expert";

const HOSPITAL_ALIASES = {
  pkuih: ["北京大学国际医院", "北大医疗国际医院"],
  health: ["北大医疗健康管理中心", "北京大学国际医院健康管理中心"],
  rehab: ["北京北大医疗康复医院", "北大医疗康复医院"],
  ocean: ["北大医疗海洋石油医院", "海洋石油医院"],
  zibo: ["北大医疗淄博医院", "淄博医院"],
  luzhong: ["北大医疗鲁中医学中心总院（鲁中院区）", "北大医疗鲁中医院", "鲁中医院"],
  luan: ["北大医疗潞安医院", "潞安医院"],
  kaide: ["株洲恺德心血管病医院", "北大医疗恺德心血管病医院", "恺德医院"],
  shenzhen: ["深圳北医康复医院", "深圳康复医院"]
};

const DEPT_ALIASES = {
  呼吸科: ["呼吸"],
  呼吸: ["呼吸"],
  心血管: ["心血管"],
  肿瘤: ["肿瘤"],
  肾病: ["肾病"],
  内分泌: ["内分泌"],
  内分泌代谢: ["内分泌"],
  儿科: ["儿科"],
  儿童: ["儿科"],
  全科: ["全科"],
  全科健管: ["全科"],
  神经内科: ["神经内科"],
  骨科: ["骨科"],
  康复科: ["康复"],
  中医科: ["中医"],
  心理: ["心理"],
  睡眠: ["睡眠", "神经内科"],
  急救应急: ["急诊急救", "急救"],
  皮肤医美: ["皮肤医美", "皮肤"],
  感染肝病: ["感染肝病", "感染"],
  临床营养: ["临床营养"],
  妇科: ["妇科"]
};

export function normalizeHospitals() {
  return hospitalsRaw.map((hospital) => {
    const province = provinceName(hospital.province);
    return {
      ...hospital,
      name: hospital.name,
      fullName: hospital.name,
      short: hospital.short,
      province,
      city: cityName(hospital.city, province),
      region: provinceName(hospital.region),
      contactPhone: hospital.phone,
      active: true
    };
  });
}

export function normalizeExperts() {
  return expertsRaw.map((expert) => {
    const leadDays = expertLeadDays(expert);
    return withExpertDayPolicy({
      ...expert,
      name: expert.name,
      published: expert.active !== false,
      active: expert.active !== false,
      gender: ["male", "female"].includes(expert.gender)
        ? expert.gender
        : "neutral",
      avatar:
        expert.photo ||
        (expert.gender === "female"
          ? "assets/avatars/doctor-female.svg"
          : expert.gender === "male"
            ? "assets/avatars/doctor-male.svg"
            : "assets/avatars/doctor-neutral.svg"),
      coverageCities: normalizeCoverageCities(expert.coverageCities),
      coverageRegions: normalizeCoverageCities(
        expert.coverageRegions || expert.coverageCities
      ),
      services: Array.isArray(expert.services) ? [...expert.services] : [],
      leadDays,
      profileUrl: String(expert.profileUrl || "").trim()
    });
  });
}

export function normalizeSeasonal() {
  return seasonalRaw.map((item) => ({
    ...item,
    image: SEASON_IMAGES[Number(item.month) - 1]
  }));
}

function hospitalMatchesRow(hospital, row) {
  if (!row.hospital) return false;
  const aliases = HOSPITAL_ALIASES[hospital.id] || [hospital.name];
  return aliases.some(
    (name) =>
      row.hospital === name ||
      row.hospital.includes(name) ||
      name.includes(row.hospital)
  );
}

function topicDeptMatches(doctorDept, topicDept) {
  const left = String(doctorDept || "");
  const right = String(topicDept || "").replace(/科$/, "");
  if (!left || !right) return false;
  if (left.includes(right) || right.includes(left.replace(/科$/, ""))) return true;
  const aliases = DEPT_ALIASES[right] || [];
  return aliases.some((alias) => left.includes(alias));
}

function defaultCoverageForHospital(hospital) {
  const province = hospital.province.replace(/[省市]/g, "");
  const coverageMap = {
    北京: "北京/京外",
    天津: "天津",
    山东: "山东省内",
    湖南: "湖南",
    山西: "山西"
  };
  if (coverageMap[province]) return [coverageMap[province]];
  if (province === "广东" && hospital.city.replace(/市$/, "") === "深圳") {
    return ["深圳"];
  }
  return [province];
}

function buildThemes(hospitals, experts, seasonal) {
  const themes = [];
  const exactNames = new Set();
  hospitals.forEach((hospital) => {
    const hospitalExperts = experts.filter(
      (expert) =>
        expert.hospitalId === hospital.id &&
        expert.published &&
        expert.services.includes("讲座")
    );
    seasonal.forEach((season) => {
      const month = Number(season.month);
      const exactRows = themeMatchesRaw.filter(
        (row) =>
          Number(row.month) === month && hospitalMatchesRow(hospital, row)
      );
      const topics = [];
      const seenTitle = new Set();
      exactRows.forEach((row) => {
        if (topics.length >= 8 || seenTitle.has(row.topic)) return;
        const doctor = hospitalExperts.find(
          (expert) =>
            expert.name === row.doctor ||
            expert.name.includes(row.doctor) ||
            row.doctor.includes(expert.name)
        );
        if (!doctor) return;
        seenTitle.add(row.topic);
        topics.push({
          id: `theme-${hospital.id}-${month}-${topics.length + 1}`,
          dept: row.dept,
          title: row.topic,
          expertId: doctor.id,
          professionalTitle: row.title || doctor.deptTitle,
          coverage: row.coverage || "",
          coverageLabels: normalizeCoverageCities(row.coverage),
          active: true
        });
      });

      if (!topics.length) {
        season.topics.forEach((topic) => {
          if (topics.length >= 6) return;
          const doctor = hospitalExperts.find(
            (expert) =>
              topicDeptMatches(expert.dept, topic.dept) &&
              !topics.some((item) => item.expertId === expert.id)
          );
          if (!doctor) return;
          const label = defaultCoverageForHospital(hospital)[0];
          topics.push({
            id: `theme-${hospital.id}-${month}-${topics.length + 1}`,
            dept: topic.dept,
            title: topic.title,
            expertId: doctor.id,
            professionalTitle: doctor.deptTitle,
            coverage: label,
            coverageLabels: [label],
            active: true
          });
        });
      }

      if (!topics.length && hospitalExperts.length) {
        const fallback = hospitalExperts[0];
        topics.push({
          id: `theme-${hospital.id}-${month}-fallback`,
          dept: fallback.dept,
          title: season.topics[0]?.title || "企业员工健康守护",
          expertId: fallback.id,
          professionalTitle: fallback.deptTitle,
          coverage: defaultCoverageForHospital(hospital)[0],
          coverageLabels: defaultCoverageForHospital(hospital),
          active: true
        });
      }

      const coverageLabels = unique(
        topics.flatMap((topic) => topic.coverageLabels || [])
      );
      themes.push({
        id: `theme-${hospital.id}-${month}`,
        hospitalId: hospital.id,
        month,
        season: season.season,
        focus: season.focus,
        diseases: season.diseases,
        industries: season.industries,
        image: SEASON_IMAGES[month - 1],
        intro: `本月时令聚焦「${season.season.replace(
          /^（.*?）\s*/,
          ""
        )}」。由${hospital.name}专家团队围绕${season.focus}开展企业讲座，重点关注${
          season.diseases
        }。`,
        coverageLabels: coverageLabels.length
          ? coverageLabels
          : defaultCoverageForHospital(hospital),
        expertIds: unique(topics.map((topic) => topic.expertId)),
        topics,
        active: true,
        updatedAt: new Date().toISOString()
      });
      exactRows.forEach((row) => exactNames.add(`${hospital.id}-${month}-${row.doctor}`));
    });
  });
  return themes;
}

export function buildSlots(experts) {
  const today = startOfDay();
  const slots = {};
  experts.forEach((expert, index) => {
    if (!expert.published) return;
    const map = {};
    const lead = expertLeadDays(expert);
    for (let offset = lead; offset <= lead + 100; offset += 1) {
      const date = addDays(today, offset);
      const day = date.getDay();
      if (day === 0) continue;
      if (index % 5 === 0 && day === 6) continue;
      if (index % 7 === 0 && day === 1) continue;
      if (index % 6 === 0 && day === 5) continue;
      map[isoDate(date)] =
        expert.tier === "elite" ? 1 : day === 3 || day === 4 ? 2 : 1;
    }
    slots[expert.id] = map;
  });
  return slots;
}

function availableDateFor(slots, expert, offset = 0) {
  const dates = Object.entries(slots[expert.id] || {})
    .filter(([, count]) => count > 0)
    .map(([date]) => date)
    .sort();
  return dates[Math.min(offset, Math.max(0, dates.length - 1))] || "";
}

export function buildSeedState() {
  const hospitals = normalizeHospitals();
  const experts = normalizeExperts();
  const seasonal = normalizeSeasonal();
  const themes = buildThemes(hospitals, experts, seasonal);
  const slots = buildSlots(experts);
  const now = new Date().toISOString();

  const users = DEFAULT_INSTITUTION_ACCOUNTS.map((account) => ({
    ...DEMO_PROFILE,
    ...account,
    createdAt: now,
    updatedAt: now,
    profileCompleted: true
  }));

  const institutionAccounts = DEFAULT_INSTITUTION_ACCOUNTS.map((account) => ({
    ...account,
    createdAt: now,
    updatedAt: now
  }));

  const pkuSpecialist =
    experts.find(
      (expert) =>
        expert.hospitalId === "pkuih" &&
        expert.tier === "specialist" &&
        expert.services.includes("讲座")
    ) || experts.find((expert) => expert.hospitalId === "pkuih");
  const pkuDirector =
    experts.find(
      (expert) =>
        expert.hospitalId === "pkuih" &&
        expert.tier === "director" &&
        expert.services.includes("讲座")
    ) || pkuSpecialist;
  const theme11 = themes.find(
    (theme) => theme.hospitalId === "pkuih" && theme.month === 11
  );
  const themeTopic11 = theme11?.topics?.[0];

  const demoDate = pkuSpecialist
    ? availableDateFor(slots, pkuSpecialist, 2)
    : isoDate(addDays(startOfDay(), 14));

  const appointments = [
    {
      id: "BD-DEMO-01",
      code: "BD-DEMO-01",
      userId: DEMO_PROFILE.phone,
      orgName: DEMO_PROFILE.orgName,
      contactName: DEMO_PROFILE.name,
      contactPhone: DEMO_PROFILE.contactPhone,
      email: DEMO_PROFILE.email,
      serviceType: "讲座",
      hospitalId: "pkuih",
      hospitalName: "北京大学国际医院",
      doctorId: pkuSpecialist?.id || "",
      doctorName: pkuSpecialist?.name || "",
      tier: pkuSpecialist?.tier || "specialist",
      date: demoDate,
      activityTheme: "员工健康风险识别与日常守护",
      participants: "企业员工",
      estimatedPeople: 80,
      province: "北京市",
      city: "北京市",
      address: "北京市朝阳区建国路 88 号",
      topicId: themeTopic11?.id || "",
      topicTitle: themeTopic11?.title || "",
      themeMonth: themeTopic11 ? 11 : null,
      status: "pending",
      projectOwner: null,
      plan: null,
      clientNote: "",
      adminNote: "",
      internalNote: "",
      source: "client",
      createdAt: now,
      updatedAt: now,
      history: [
        {
          at: now,
          actor: DEMO_PROFILE.name,
          action: "提交预约",
          detail: "机构已提交活动需求，等待医院运营接单。"
        }
      ]
    },
    {
      id: "BD-DEMO-02",
      code: "BD-DEMO-02",
      userId: DEMO_PROFILE.phone,
      orgName: DEMO_PROFILE.orgName,
      contactName: DEMO_PROFILE.name,
      contactPhone: DEMO_PROFILE.contactPhone,
      email: DEMO_PROFILE.email,
      serviceType: "健康咨询",
      hospitalId: "pkuih",
      hospitalName: "北京大学国际医院",
      doctorId: pkuDirector?.id || pkuSpecialist?.id || "",
      doctorName: pkuDirector?.name || pkuSpecialist?.name || "",
      tier: pkuDirector?.tier || "director",
      date: pkuDirector ? availableDateFor(slots, pkuDirector, 6) : demoDate,
      activityTheme: "职工代谢健康与慢病风险咨询",
      participants: "企业员工及家属",
      estimatedPeople: 120,
      province: "北京市",
      city: "北京市",
      address: "北京市海淀区科学院南路 6 号",
      status: "review",
      projectOwner: {
        username: "pkuih",
        name: "周老师",
        phone: "13800001111"
      },
      plan: {
        activityTheme: "职工代谢健康与慢病风险咨询",
        time: "全天",
        location: "企业报告厅",
        address: "北京市海淀区科学院南路 6 号",
        outline:
          "围绕血压、血糖、血脂、体重管理等常见健康风险开展现场咨询。",
        agenda:
          "09:00-09:20 场地准备\\n09:20-11:30 分组健康咨询\\n13:30-16:30 报告解读\\n16:30-17:00 汇总答疑",
        team: "院方项目组：周老师、专家助理",
        notes: "建议企业提前收集员工体检报告，现场分时段到场。",
        attachments: [],
        updatedAt: now
      },
      clientNote: "",
      adminNote: "现场需预留独立咨询区。",
      internalNote: "客户去年做过同类活动，可复用签到与动线方案。",
      source: "client",
      createdAt: now,
      updatedAt: now,
      history: [
        {
          at: now,
          actor: DEMO_PROFILE.name,
          action: "提交预约",
          detail: "机构已提交活动需求。"
        },
        {
          at: now,
          actor: "周老师",
          action: "接单并提交方案",
          detail: "项目负责人已完善活动方案并发起确认。"
        }
      ]
    },
    {
      id: "BD-DEMO-03",
      code: "BD-DEMO-03",
      userId: DEMO_PROFILE.phone,
      orgName: DEMO_PROFILE.orgName,
      contactName: DEMO_PROFILE.name,
      contactPhone: DEMO_PROFILE.contactPhone,
      email: DEMO_PROFILE.email,
      serviceType: "健康咨询",
      hospitalId: "pkuih",
      hospitalName: "北京大学国际医院",
      doctorId: pkuDirector?.id || pkuSpecialist?.id || "",
      doctorName: pkuDirector?.name || pkuSpecialist?.name || "",
      tier: pkuDirector?.tier || "director",
      date: pkuDirector ? availableDateFor(slots, pkuDirector, 8) : demoDate,
      activityTheme: "企业员工代谢健康与体重管理咨询",
      participants: "全体职工",
      estimatedPeople: 120,
      province: "北京市",
      city: "北京市",
      venueName: "B1 员工活动中心",
      address: "北京市朝阳区望京 SOHO T1",
      status: "confirmed",
      projectOwner: {
        username: "pkuih",
        name: "周老师",
        phone: "13800001111"
      },
      plan: {
        activityTheme: "企业员工代谢健康与体重管理咨询",
        time: "全天",
        location: "B1 员工活动中心",
        address: "北京市朝阳区望京 SOHO T1",
        outline: "血压、体脂与腰围测量；代谢风险分层；个体化饮食与运动建议。",
        agenda:
          "09:00-09:20 场地准备\n09:20-11:30 分组健康咨询\n13:30-16:30 分组健康咨询\n16:30-17:00 汇总答疑",
        team: "周老师（项目负责人）、张老师（现场执行）",
        notes: "已确认场地与设备。",
        attachments: [],
        updatedAt: now
      },
      clientNote: "需要分时段到场，现场提供血压与体脂测量。",
      adminNote: "",
      internalNote: "已确认场地与设备。",
      source: "client",
      createdAt: now,
      updatedAt: now,
      confirmedAt: now,
      history: [
        {
          at: now,
          actor: DEMO_PROFILE.name,
          action: "提交预约",
          detail: "机构已提交活动需求。"
        },
        {
          at: now,
          actor: "周老师",
          action: "确认方案",
          detail: "机构已确认最终活动方案。"
        }
      ]
    },
    {
      id: "BD-DEMO-04",
      code: "BD-DEMO-04",
      userId: DEMO_PROFILE.phone,
      orgName: DEMO_PROFILE.orgName,
      contactName: DEMO_PROFILE.name,
      contactPhone: DEMO_PROFILE.contactPhone,
      email: DEMO_PROFILE.email,
      serviceType: "讲座",
      hospitalId: "pkuih",
      hospitalName: "北京大学国际医院",
      doctorId: pkuSpecialist?.id || "",
      doctorName: pkuSpecialist?.name || "",
      tier: pkuSpecialist?.tier || "specialist",
      date: pkuSpecialist ? availableDateFor(slots, pkuSpecialist, 10) : demoDate,
      activityTheme: "高压职场人群的睡眠与精力管理",
      participants: "核心业务团队",
      estimatedPeople: 70,
      province: "北京市",
      city: "北京市",
      venueName: "12 层客户活动厅",
      address: "北京市朝阳区望京国际商务区 A 座",
      status: "planning",
      projectOwner: {
        username: "pkuih",
        name: "周老师",
        phone: "13800001111"
      },
      plan: null,
      clientNote: "希望加入现场互动答疑，活动对象以业务骨干为主。",
      adminNote: "",
      internalNote: "已接单，等待与机构确认最终课题和现场流程。",
      source: "client",
      createdAt: now,
      updatedAt: now,
      acceptedAt: now,
      history: [
        {
          at: now,
          actor: DEMO_PROFILE.name,
          action: "提交预约",
          detail: "机构已提交活动需求。"
        },
        {
          at: now,
          actor: "周老师",
          action: "接单",
          detail: "周老师已接单，成为本项目对接人。"
        }
      ]
    }
  ];

  const demandDoctor =
    experts.find(
      (expert) =>
        expert.hospitalId === "shenzhen" && expert.services.includes("讲座")
    ) || experts.find((expert) => expert.hospitalId === "shenzhen");
  const demands = [
    {
      id: "RQ-DEMO-01",
      code: "REQ-DEMO-01",
      userId: DEMO_PROFILE.phone,
      orgName: DEMO_PROFILE.orgName,
      contactName: DEMO_PROFILE.name,
      contactPhone: DEMO_PROFILE.contactPhone,
      email: DEMO_PROFILE.email,
      targetType: "hospital",
      targetHospitalId: "shenzhen",
      targetHospitalName: "深圳北医康复医院",
      serviceType: "1V1报告解读",
      province: "广东省",
      city: "深圳市",
      preferredMonth: 12,
      preferredDate: "",
      participants: "高净值客户",
      estimatedPeople: 30,
      topic: "体检报告一对一解读",
      note: "希望安排康复科或全科方向专家，可配合客户时间。",
      status: "pending",
      matched: null,
      convertedAppointmentId: "",
      contactNote: "",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "RQ-DEMO-02",
      code: "REQ-DEMO-02",
      userId: "13900000001",
      orgName: "大湾区企业健康服务有限公司",
      contactName: "孙老师",
      contactPhone: "13900000001",
      email: "qa.south@example.com",
      targetType: "group",
      targetHospitalId: "",
      targetHospitalName: "集团企康办",
      serviceType: "讲座",
      province: "广东省",
      city: "深圳市",
      preferredMonth: 12,
      preferredDate: "",
      participants: "企业管理层",
      estimatedPeople: 50,
      topic: "年终健康管理与心脑血管风险预防",
      note: "需要主任及以上专家，优先可覆盖深圳的专家。",
      status: "contacted",
      matched: null,
      convertedAppointmentId: "",
      contactNote: "已电话沟通，正在协调专家资源。",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "XQ-DEMO-01",
      code: "XQ-DEMO-01",
      userId: DEMO_PROFILE.phone,
      orgName: DEMO_PROFILE.orgName,
      contactName: DEMO_PROFILE.name,
      contactPhone: DEMO_PROFILE.contactPhone,
      email: DEMO_PROFILE.email,
      targetType: "hospital",
      targetHospitalId: "pkuih",
      targetHospitalName: "北京大学国际医院",
      serviceType: "健康咨询",
      province: "北京市",
      city: "北京市",
      preferredMonth: null,
      preferredDate: isoDate(addDays(startOfDay(), 20)),
      participants: "一线员工与司机班组",
      estimatedPeople: 120,
      topic: "企业园区颈肩腰腿痛健康咨询",
      note: "希望安排康复或骨科方向医生，现场可分两组咨询。",
      status: "pending",
      matched: null,
      convertedAppointmentId: "",
      contactNote: "",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "XQ-DEMO-02",
      code: "XQ-DEMO-02",
      userId: DEMO_PROFILE.phone,
      orgName: DEMO_PROFILE.orgName,
      contactName: DEMO_PROFILE.name,
      contactPhone: DEMO_PROFILE.contactPhone,
      email: DEMO_PROFILE.email,
      targetType: "hospital",
      targetHospitalId: "pkuih",
      targetHospitalName: "北京大学国际医院",
      serviceType: "1V1报告解读",
      province: "北京市",
      city: "北京市",
      preferredMonth: null,
      preferredDate: isoDate(addDays(startOfDay(), 26)),
      participants: "管理层 12 人",
      estimatedPeople: 12,
      topic: "管理层一对一健康咨询",
      note: "希望安排全科或心血管方向专家。",
      status: "contacted",
      matched: null,
      convertedAppointmentId: "",
      contactNote: "已电话沟通，建议采用全科 + 心血管方向专家分组咨询。",
      operator: {
        username: "pkuih",
        name: "周老师",
        phone: "13800001111"
      },
      contactedAt: now,
      createdAt: now,
      updatedAt: now
    }
  ];

  return {
    experts,
    hospitals,
    seasonal,
    themes,
    slots,
    users,
    institutionAccounts,
    appointments,
    demands,
    adminAccounts: DEFAULT_ADMIN_ACCOUNTS.map((item) => ({ ...item })),
    organizations: DEFAULT_ORGANIZATIONS.map((item) => ({ ...item })),
    planTemplates: DEFAULT_PLAN_TEMPLATES.map((item) => ({
      ...item,
      fields: { ...item.fields }
    })),
    posters: POSTER_SEEDS.map((item) => ({ ...item })),
    pushCopies: [],
    operationLogs: [
      {
        id: uid("LOG"),
        action: "初始化演示数据",
        detail: "Vue 版演示环境已创建，包含医院、专家、时令主题与演示预约。",
        actor: { name: "系统", role: "system", username: "system" },
        at: now
      }
    ],
    preferences: {
      city: "北京市",
      province: "北京市",
      hospitalId: "pkuih",
      coords: null,
      locationStatus: "idle",
      lastPortal: "client"
    },
    chinaCities: chinaCitiesRaw,
    seedVersion: "2026.11.27-vue-1",
    stats: { themeRows: themeMatchesRaw.length }
  };
}

export function cityOptions() {
  return chinaCitiesRaw;
}
