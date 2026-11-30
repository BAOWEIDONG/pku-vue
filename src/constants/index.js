export const APP_NAME = "名医入企";
export const DEMO_CODE = "888888";
export const STORAGE_PREFIX = "pku_vue_h6_";

export const STORAGE_KEYS = Object.freeze({
  seedVersion: "seed_version",
  roleDefaultsVersion: "role_defaults_version",
  demoRecords: "demo_records",
  demoDefaultsVersion: "demo_defaults_version",
  experts: "experts",
  hospitals: "hospitals",
  seasonal: "seasonal",
  themes: "themes",
  slots: "slots",
  users: "users",
  institutionAccounts: "institution_accounts",
  session: "session",
  lastPortal: "last_portal",
  appointments: "appointments",
  demands: "demands",
  adminAccounts: "admin_accounts",
  adminSession: "admin_session",
  planTemplates: "plan_templates",
  organizations: "organizations",
  pushCopies: "push_copies",
  posters: "marketing_posters",
  operationLogs: "operation_logs",
  preferences: "preferences",
  fontScale: "font_scale",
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

export const DEFAULT_ORGANIZATIONS = Object.freeze([
  { id: "org-demo-insurance", name: "示例保险有限公司", type: "保险公司", region: "北京市", active: true },
  { id: "org-demo-fullflow", name: "全链路测试集团", type: "企业", region: "北京市", active: true },
  { id: "org-demo-east", name: "华东员工关怀中心", type: "企业", region: "上海市", active: true },
  { id: "org-demo-south", name: "大湾区企业健康服务有限公司", type: "保险公司", region: "广东省", active: true },
  { id: "org-picc", name: "中国人民财产保险股份有限公司", type: "保险公司", region: "北京市", active: true },
  { id: "org-chinalife", name: "中国人寿保险股份有限公司", type: "保险公司", region: "北京市", active: true },
  { id: "org-pingan", name: "中国平安保险（集团）股份有限公司", type: "保险公司", region: "广东省", active: true },
  { id: "org-cpic", name: "中国太平洋保险（集团）股份有限公司", type: "保险公司", region: "上海市", active: true },
  { id: "org-taikang", name: "泰康保险集团股份有限公司", type: "保险公司", region: "北京市", active: true },
  { id: "org-newchina", name: "新华人寿保险股份有限公司", type: "保险公司", region: "北京市", active: true },
  { id: "org-aia", name: "友邦人寿保险有限公司", type: "保险公司", region: "上海市", active: true },
  { id: "org-taiping", name: "太平人寿保险有限公司", type: "保险公司", region: "上海市", active: true },
  { id: "org-sinosafe", name: "华安财产保险股份有限公司", type: "保险公司", region: "广东省", active: true },
  { id: "org-cmb", name: "招商银行股份有限公司", type: "银行", region: "广东省", active: true },
  { id: "org-icbc", name: "中国工商银行股份有限公司", type: "银行", region: "北京市", active: true },
  { id: "org-ccb", name: "中国建设银行股份有限公司", type: "银行", region: "北京市", active: true },
  { id: "org-boc", name: "中国银行股份有限公司", type: "银行", region: "北京市", active: true },
  { id: "org-abc", name: "中国农业银行股份有限公司", type: "银行", region: "北京市", active: true },
  { id: "org-bocom", name: "交通银行股份有限公司", type: "银行", region: "上海市", active: true },
  { id: "org-citicbank", name: "中信银行股份有限公司", type: "银行", region: "北京市", active: true },
  { id: "org-spdb", name: "上海浦东发展银行股份有限公司", type: "银行", region: "上海市", active: true },
  { id: "org-cib", name: "兴业银行股份有限公司", type: "银行", region: "福建省", active: true },
  { id: "org-cmbc", name: "中国民生银行股份有限公司", type: "银行", region: "北京市", active: true },
  { id: "org-citicsec", name: "中信证券股份有限公司", type: "证券", region: "广东省", active: true },
  { id: "org-htsc", name: "华泰证券股份有限公司", type: "证券", region: "江苏省", active: true },
  { id: "org-cms", name: "招商证券股份有限公司", type: "证券", region: "广东省", active: true },
  { id: "org-gtja", name: "国泰君安证券股份有限公司", type: "证券", region: "上海市", active: true },
  { id: "org-efunds", name: "易方达基金管理有限公司", type: "基金", region: "广东省", active: true },
  { id: "org-chinaamc", name: "华夏基金管理有限公司", type: "基金", region: "北京市", active: true },
  { id: "org-citictrust", name: "中信信托有限责任公司", type: "信托", region: "北京市", active: true },
  { id: "org-cr", name: "华润（集团）有限公司", type: "企业", region: "广东省", active: true },
  { id: "org-cofco", name: "中粮集团有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-sgcc", name: "国家电网有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-cmcc", name: "中国移动通信集团有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-unicom", name: "中国联合网络通信集团有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-jd", name: "京东集团股份有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-bytedance", name: "北京字节跳动科技有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-tencent", name: "深圳市腾讯计算机系统有限公司", type: "企业", region: "广东省", active: true },
  { id: "org-alibaba", name: "阿里巴巴（中国）有限公司", type: "企业", region: "浙江省", active: true },
  { id: "org-meituan", name: "北京三快在线科技有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-xiaomi", name: "小米科技有限责任公司", type: "企业", region: "北京市", active: true },
  { id: "org-lenovo", name: "联想控股股份有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-haier", name: "海尔智家股份有限公司", type: "企业", region: "山东省", active: true },
  { id: "org-vanke", name: "万科企业股份有限公司", type: "企业", region: "广东省", active: true },
  { id: "org-sf", name: "顺丰控股股份有限公司", type: "企业", region: "广东省", active: true },
  { id: "org-crrc", name: "中国中车股份有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-cscec", name: "中国建筑股份有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-sinopec", name: "中国石油化工股份有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-petrochina", name: "中国石油天然气股份有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-airchina", name: "中国国际航空股份有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-crcc", name: "中国铁建股份有限公司", type: "企业", region: "北京市", active: true },
  { id: "org-customs", name: "中华人民共和国海关总署", type: "政府机关", region: "北京市", active: true },
  { id: "org-tsinghua", name: "清华大学", type: "事业单位", region: "北京市", active: true },
  { id: "org-pku", name: "北京大学", type: "事业单位", region: "北京市", active: true }
]);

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
  viewer: {
    id: "viewer",
    label: "集团数据查看员",
    short: "只读",
    desc: "可查看全部医院、项目与配置数据，不能新增、编辑、保存或停用"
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
    username: "observer",
    password: "pkuih2026",
    name: "集团数据查看员",
    phone: "13800001000",
    role: "viewer",
    hospitalId: "",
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

export const DEFAULT_PLAN_TEMPLATES = Object.freeze([
  {
    id: "tpl-standard-lecture",
    name: "标准讲座方案",
    hospitalId: "",
    serviceType: "讲座",
    fields: {
      activityTheme: "",
      time: "全天",
      location: "",
      address: "",
      outline:
        "1. 企业人群健康风险概览\n2. 专家主题分享\n3. 常见问题与误区\n4. 现场问答与健康咨询",
      agenda:
        "09:00-09:20 签到与开场\n09:20-10:20 专家主题分享\n10:20-10:50 现场问答\n10:50-11:30 健康咨询",
      team: "院方项目负责人、现场执行",
      notes:
        "院方已完成专家与课题匹配，请确认活动日期、地点与流程。如人数或场地有变化，请提前联系项目对接人。"
    },
    active: true
  },
  {
    id: "tpl-standard-consult",
    name: "企业健康咨询",
    hospitalId: "",
    serviceType: "健康咨询",
    fields: {
      activityTheme: "",
      time: "全天",
      location: "",
      address: "",
      outline:
        "1. 健康风险筛查\n2. 分组一对一咨询\n3. 重点人群健康建议\n4. 现场问题汇总",
      agenda:
        "09:00-09:20 场地准备与签到\n09:20-11:30 分组健康咨询\n11:30-12:00 汇总答疑",
      team: "院方项目负责人、现场执行",
      notes:
        "院方已完成咨询专家与现场安排，请确认活动日期、场地与人员组织方式。如需调整，请提前联系项目对接人。"
    },
    active: true
  }
]);

export const DEFAULT_PLAN_TEMPLATE = Object.freeze({
  ...DEFAULT_PLAN_TEMPLATES[0],
  fields: Object.freeze({ ...DEFAULT_PLAN_TEMPLATES[0].fields })
});

export const POSTER_SEEDS = Object.freeze([
  {
    id: "poster-brand",
    eyebrow: "权威主视觉",
    title: "让权威医疗，走近企业",
    desc: "以医院品牌、名医团队与三级专家资源为核心，适合活动预热和朋友圈传播。",
    tags: ["医院权威", "名医资源", "品牌传播"],
    image: "assets/posters/poster-brand.webp",
    thumb: "assets/posters/thumbs/poster-brand.webp",
    ownerType: "system",
    hospitalId: "",
    active: true
  },
  {
    id: "poster-lecture",
    eyebrow: "专家阵容",
    title: "院士级资源，为企业开讲",
    desc: "突出临床专家阵容、重点学科覆盖与分层匹配能力。",
    tags: ["专家阵容", "重点学科", "三级资源"],
    image: "assets/posters/poster-lecture.webp",
    thumb: "assets/posters/thumbs/poster-lecture.webp",
    ownerType: "system",
    hospitalId: "",
    active: true
  },
  {
    id: "poster-premium",
    eyebrow: "保险高客答谢",
    title: "把名医，请到客户身边",
    desc: "面向保险高客沙龙与客户答谢会，强调名医面对面与专属策划。",
    tags: ["保险高客", "客户答谢", "专属策划"],
    image: "assets/posters/poster-premium.webp",
    thumb: "assets/posters/thumbs/poster-premium.webp",
    ownerType: "system",
    hospitalId: "",
    active: true
  },
  {
    id: "poster-care",
    eyebrow: "企业健康价值",
    title: "一场讲座，四重价值",
    desc: "从员工健康素养、组织活力到雇主品牌与客户连接，说明企业健康活动价值。",
    tags: ["企业价值", "员工关怀", "雇主品牌"],
    image: "assets/posters/poster-care.webp",
    thumb: "assets/posters/thumbs/poster-care.webp",
    ownerType: "system",
    hospitalId: "",
    active: true
  }
]);

/*
 * 旧版演示数据在迁移时曾使用下面这组名称。保留常量仅用于兼容仍可能读取
 * 这些字段的历史导出数据，当前初始化数据统一使用上方的新结构。
 */
export const LEGACY_POSTER_TITLES = Object.freeze({
  "poster-brand": "白大褂到企",
  "poster-lecture": "名医入企 · 健康讲座",
  "poster-premium": "旗舰专家资源",
  "poster-care": "企业健康守护"
});

export const LEGACY_PLAN_TEMPLATE_NAME = "标准入企健康讲座";

export const LEGACY_PLAN_TEMPLATE_ID = "tpl-standard";

export const LEGACY_DEFAULT_PLAN_TEMPLATE = Object.freeze({
  id: "tpl-standard",
  name: "标准入企健康讲座",
  hospitalId: "",
  fields: {
    activityTheme: "企业员工健康守护专题",
    time: "全天",
    location: "",
    address: "",
    outline:
      "1. 开场与健康风险认知\n2. 专家主题分享\n3. 现场问答与互动\n4. 健康资料发放",
    agenda:
      "09:00-09:20 场地准备与签到\n09:20-11:30 专家讲座\n11:30-12:00 现场答疑",
    team: "院方项目负责人、专家助理",
    notes: ""
  },
  active: true
});

export const SEASON_IMAGES = Object.freeze(
  Array.from({ length: 12 }, (_, index) => {
    const month = String(index + 1).padStart(2, "0");
    return `assets/themes/theme-${month}.jpg`;
  })
);

export const SERVICE_LINK = "https://baoweidong.github.io/pku-vue/";
export const ATTACHMENT_LIMIT_BYTES = 20 * 1024 * 1024;
