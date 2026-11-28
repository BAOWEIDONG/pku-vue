export const APP_NAME = "名医入企";
export const DEMO_CODE = "888888";
export const STORAGE_PREFIX = "pku_vue_h6_";

export const STORAGE_KEYS = Object.freeze({
  seedVersion: "seed_version",
  experts: "experts",
  hospitals: "hospitals",
  seasonal: "seasonal",
  themes: "themes",
  slots: "slots",
  users: "users",
  institutionAccounts: "institution_accounts",
  session: "session",
  appointments: "appointments",
  demands: "demands",
  adminAccounts: "admin_accounts",
  adminSession: "admin_session",
  planTemplates: "plan_templates",
  pushCopies: "push_copies",
  posters: "marketing_posters",
  operationLogs: "operation_logs",
  preferences: "preferences",
  notifications: "notifications"
});

export const TIERS = Object.freeze({
  elite: {
    id: "elite",
    name: "第一梯队 · 大咖医生",
    short: "大咖",
    leadDays: 30,
    cancelDays: 30,
    tag: "旗舰资源"
  },
  director: {
    id: "director",
    name: "第二梯队 · 主任专家",
    short: "主任",
    leadDays: 14,
    cancelDays: 7,
    tag: "专题定制"
  },
  specialist: {
    id: "specialist",
    name: "第三梯队 · 专业医生",
    short: "专业",
    leadDays: 7,
    cancelDays: 7,
    tag: "快速响应"
  }
});

export const TIER_ORDER = ["elite", "director", "specialist"];
export const CLIENT_TIER_ORDER = ["specialist", "director", "elite"];

export const SERVICES = Object.freeze([
  { id: "讲座", label: "健康讲座", short: "健康讲座", desc: "主题分享 + 现场问答" },
  { id: "健康咨询", label: "健康咨询", short: "健康咨询", desc: "健康筛查 + 现场咨询" },
  {
    id: "1V1报告解读",
    label: "1V1报告解读",
    short: "1V1报告解读",
    desc: "报告解读 · 一对一咨询"
  }
]);

export const SERVICE_IDS = SERVICES.map((item) => item.id);
export const INSTITUTION_TYPES = [
  "保险公司",
  "银行",
  "证券",
  "基金",
  "信托",
  "企业",
  "事业单位",
  "政府机关",
  "医疗健康机构",
  "其他机构"
];

export const APPOINTMENT_STATUS = Object.freeze({
  pending: { label: "待接单", cls: "is-pending", help: "已提交，等待院方接单" },
  planning: {
    label: "方案制作中",
    cls: "is-planning",
    help: "院方已接单，正在确认方案"
  },
  review: {
    label: "方案待确认",
    cls: "is-review",
    help: "院方已提交方案，请确认"
  },
  revision: {
    label: "待修改",
    cls: "is-revision",
    help: "已提交修改意见，等待院方更新"
  },
  confirmed: {
    label: "已确认",
    cls: "is-confirmed",
    help: "方案已确认，等待活动执行"
  },
  completed: { label: "已完成", cls: "is-done", help: "活动已完成" },
  cancelled: { label: "已取消", cls: "is-cancelled", help: "预约已取消" }
});

export const DEMAND_STATUS = Object.freeze({
  pending: { label: "待联系", cls: "is-pending" },
  contacted: { label: "已联系", cls: "is-planning" },
  matched: { label: "已匹配", cls: "is-confirmed" },
  converted: { label: "已生成预约", cls: "is-confirmed" },
  closed: { label: "已关闭", cls: "is-cancelled" },
  cancelled: { label: "已取消", cls: "is-cancelled" }
});

export const ADMIN_ROLES = Object.freeze({
  superadmin: {
    id: "superadmin",
    label: "超级管理员",
    short: "超管",
    desc: "管理全部医院、专家、号源、账号与需求池"
  },
  operator: {
    id: "operator",
    label: "医院运营 / 项目负责人",
    short: "运营",
    desc: "维护本院专家号源，接单并跟进项目"
  }
});

export const DEMO_PROFILE = Object.freeze({
  phone: "13800000001",
  contactPhone: "13800000001",
  name: "王经理",
  orgName: "示例保险有限公司",
  orgType: "保险公司",
  title: "客户健康负责人",
  email: "wangjingli@example.com",
  province: "北京市",
  city: "北京市"
});

export const DEFAULT_INSTITUTION_ACCOUNTS = Object.freeze([
  { ...DEMO_PROFILE, active: true },
  {
    phone: "13800000009",
    name: "全链路验收",
    orgName: "全链路测试集团",
    orgType: "企业",
    title: "员工健康负责人",
    contactPhone: "13800000009",
    email: "qa.fullflow@example.com",
    province: "北京市",
    city: "北京市",
    active: true
  },
  {
    phone: "13911113333",
    name: "赵老师",
    orgName: "华东员工关怀中心",
    orgType: "企业",
    title: "员工关怀负责人",
    contactPhone: "13911113333",
    email: "qa.east@example.com",
    province: "上海市",
    city: "上海市",
    active: true
  },
  {
    phone: "13900000001",
    name: "孙老师",
    orgName: "大湾区企业健康服务有限公司",
    orgType: "保险公司",
    title: "客户服务负责人",
    contactPhone: "13900000001",
    email: "qa.south@example.com",
    province: "广东省",
    city: "深圳市",
    active: true
  }
]);

export const DEFAULT_ADMIN_ACCOUNTS = Object.freeze([
  {
    username: "admin",
    password: "pkuih2026",
    name: "李老师",
    phone: "13800009999",
    role: "superadmin",
    hospitalId: "",
    active: true
  },
  {
    username: "pkuih",
    password: "pkuih2026",
    name: "周老师",
    phone: "13800001111",
    role: "operator",
    hospitalId: "pkuih",
    active: true
  },
  {
    username: "shenzhen",
    password: "pkuih2026",
    name: "陈老师",
    phone: "13800002222",
    role: "operator",
    hospitalId: "shenzhen",
    active: true
  },
  {
    username: "health",
    password: "pkuih2026",
    name: "赵老师",
    phone: "13800003333",
    role: "operator",
    hospitalId: "health",
    active: true
  },
  {
    username: "rehab",
    password: "pkuih2026",
    name: "孙老师",
    phone: "13800004444",
    role: "operator",
    hospitalId: "rehab",
    active: true
  },
  {
    username: "ocean",
    password: "pkuih2026",
    name: "刘老师",
    phone: "13800005555",
    role: "operator",
    hospitalId: "ocean",
    active: true
  },
  {
    username: "zibo",
    password: "pkuih2026",
    name: "王老师",
    phone: "13800006666",
    role: "operator",
    hospitalId: "zibo",
    active: true
  },
  {
    username: "luzhong",
    password: "pkuih2026",
    name: "张老师",
    phone: "13800007777",
    role: "operator",
    hospitalId: "luzhong",
    active: true
  },
  {
    username: "luan",
    password: "pkuih2026",
    name: "杨老师",
    phone: "13800008888",
    role: "operator",
    hospitalId: "luan",
    active: true
  },
  {
    username: "kaide",
    password: "pkuih2026",
    name: "胡老师",
    phone: "13800001234",
    role: "operator",
    hospitalId: "kaide",
    active: true
  }
]);

export const DEFAULT_PLAN_TEMPLATE = Object.freeze({
  id: "tpl-standard",
  name: "标准入企健康讲座",
  hospitalId: "",
  fields: {
    activityTheme: "企业员工健康守护专题",
    time: "全天",
    location: "",
    address: "",
    outline:
      "1. 开场与健康风险认知\\n2. 专家主题分享\\n3. 现场问答与互动\\n4. 健康资料发放",
    agenda:
      "09:00-09:20 场地准备与签到\\n09:20-11:30 专家讲座\\n11:30-12:00 现场答疑",
    team: "院方项目负责人、专家助理",
    notes: ""
  },
  active: true
});

export const POSTER_SEEDS = Object.freeze([
  {
    id: "poster-lecture",
    title: "名医入企 · 健康讲座",
    image: "assets/posters/poster-lecture.webp",
    ownerType: "system",
    hospitalId: "",
    active: true
  },
  {
    id: "poster-premium",
    title: "旗舰专家资源",
    image: "assets/posters/poster-premium.webp",
    ownerType: "system",
    hospitalId: "",
    active: true
  },
  {
    id: "poster-care",
    title: "企业健康守护",
    image: "assets/posters/poster-care.webp",
    ownerType: "system",
    hospitalId: "",
    active: true
  },
  {
    id: "poster-brand",
    title: "白大褂到企",
    image: "assets/posters/poster-brand.webp",
    ownerType: "system",
    hospitalId: "",
    active: true
  }
]);

export const SEASON_IMAGES = Object.freeze(
  Array.from({ length: 12 }, (_, index) => {
    const month = String(index + 1).padStart(2, "0");
    return `assets/themes/theme-${month}.jpg`;
  })
);

export const SERVICE_LINK = "https://baoweidong.github.io/pku-vue/";
export const ATTACHMENT_LIMIT_BYTES = 20 * 1024 * 1024;
