/**
 * 零依赖 Mock API —— 用于前端联调与后端接口对齐。
 *
 * 启动：
 *   node mock-server/index.mjs
 *   VITE_API_MODE=api VITE_API_BASE_URL=http://localhost:4188/api/v1 npm run dev
 *
 * 说明：
 * - 数据保存在内存中，重启即恢复初始演示数据。
 * - 仅用于本地联调，未实现限流、鉴权加密、审计等生产要求。
 * - 响应结构、路径、字段与 docs/API-CONTRACT.md 完全一致，
 *   Java / Spring Boot 端可直接照此实现。
 */
import http from "node:http";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (name) =>
  JSON.parse(readFileSync(resolve(root, "src/data", name), "utf8"));

const PORT = Number(process.env.MOCK_PORT || 4188);
const PREFIX = "/api/v1";

const hospitals = readJson("hospitals.json").map((item) => ({
  ...item,
  active: true,
  contactPhone: item.phone
}));
const TIER_DAY_RULES = {
  elite: { leadDays: 30, cancelDays: 30 },
  director: { leadDays: 14, cancelDays: 7 },
  specialist: { leadDays: 7, cancelDays: 7 }
};

function dayPolicy(expert = {}) {
  const rule = TIER_DAY_RULES[expert.tier] || TIER_DAY_RULES.specialist;
  const leadValue = Number(expert.leadDays);
  const cancelValue = Number(expert.cancelDays);
  const leadDays = Number.isInteger(leadValue)
    ? Math.max(rule.leadDays, leadValue)
    : rule.leadDays;
  const cancelDays = Number.isInteger(cancelValue)
    ? Math.max(rule.cancelDays, cancelValue)
    : rule.cancelDays;
  return {
    leadDays,
    cancelDays: Math.min(leadDays, cancelDays)
  };
}

function dayPolicyError(expert = {}) {
  const rule = TIER_DAY_RULES[expert.tier] || TIER_DAY_RULES.specialist;
  const leadDays = Number(expert.leadDays);
  const cancelDays = Number(expert.cancelDays);
  if (
    !Number.isInteger(leadDays) ||
    leadDays < rule.leadDays
  ) {
    return `预约提前期不得少于 ${rule.leadDays} 天，且必须为整数。`;
  }
  if (
    !Number.isInteger(cancelDays) ||
    cancelDays < rule.cancelDays
  ) {
    return `取消提前期不得少于 ${rule.cancelDays} 天，且必须为整数。`;
  }
  if (cancelDays > leadDays) {
    return "取消提前期不能大于预约提前期。";
  }
  return "";
}

const experts = readJson("experts.json").map((expert) => ({
  ...expert,
  ...dayPolicy(expert)
}));
const seasonal = readJson("seasonal.json");
const themeRows = readJson("theme-matches.json");

const COVERAGE_BY_PROVINCE = {
  北京: "北京/京外",
  天津: "天津",
  山东: "山东省内",
  湖南: "湖南",
  山西: "山西"
};

const themes = [];
const slots = {};
const appointments = [];
const demands = [];
const templates = [
  {
    id: "tpl-standard",
    name: "标准入企健康讲座",
    hospitalId: "",
    active: true,
    fields: {
      activityTheme: "企业员工健康守护专题",
      time: "全天",
      location: "",
      address: "",
      outline: "1. 开场与健康风险认知\n2. 专家主题分享\n3. 现场问答\n4. 资料发放",
      agenda: "09:00-09:20 签到\n09:20-11:30 讲座\n11:30-12:00 答疑",
      team: "院方项目负责人、专家助理",
      notes: ""
    }
  }
];
const posters = [];
const notifications = [];
const institutionAccounts = [
  {
    phone: "13800000001",
    name: "王经理",
    orgName: "平安产险北京分公司",
    orgType: "保险公司",
    title: "客户经理",
    contactPhone: "13800000001",
    email: "wang@example.com",
    province: "北京",
    city: "北京",
    active: true
  }
];
const operatorAccounts = [
  {
    username: "admin",
    password: "pkuih2026",
    name: "集团管理员",
    phone: "13900000000",
    role: "superadmin",
    hospitalId: "",
    active: true
  },
  {
    username: "pkuih",
    password: "pkuih2026",
    name: "周老师",
    phone: "13811112222",
    role: "operator",
    hospitalId: "pkuih",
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
  }
];
const sessions = new Map();

const now = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (date, days) => {
  const next = new Date(`${date}T00:00:00+08:00`);
  next.setDate(next.getDate() + days);
  return next.toISOString().slice(0, 10);
};

function defaultCoverage(hospital) {
  const province = String(hospital.province || "").replace(/[省市]$/, "");
  if (COVERAGE_BY_PROVINCE[province]) return COVERAGE_BY_PROVINCE[province];
  if (province === "广东" && String(hospital.city).includes("深圳")) return "深圳";
  return province || "全国";
}

function buildThemes() {
  hospitals.forEach((hospital) => {
    const hospitalExperts = experts.filter(
      (expert) =>
        expert.hospitalId === hospital.id &&
        expert.published !== false &&
        (expert.services || []).includes("讲座")
    );
    seasonal.forEach((season) => {
      const month = Number(season.month);
      const rows = themeRows.filter(
        (row) =>
          Number(row.month) === month &&
          (row.hospital === hospital.name ||
            row.hospital.includes(hospital.short) ||
            hospital.name.includes(row.hospital))
      );
      const topics = [];
      rows.forEach((row) => {
        if (topics.length >= 8) return;
        const doctor = hospitalExperts.find((item) =>
          item.name.includes(row.doctor) || row.doctor.includes(item.name)
        );
        if (!doctor) return;
        topics.push({
          id: `theme-${hospital.id}-${month}-${topics.length + 1}`,
          dept: row.dept,
          title: row.topic,
          expertId: doctor.id,
          professionalTitle: row.title || doctor.deptTitle,
          coverageLabels: [row.coverage || defaultCoverage(hospital)],
          active: true
        });
      });
      if (!topics.length && hospitalExperts.length) {
        const doctor = hospitalExperts[0];
        topics.push({
          id: `theme-${hospital.id}-${month}-1`,
          dept: doctor.dept,
          title: season.topics?.[0]?.title || "企业员工健康守护",
          expertId: doctor.id,
          professionalTitle: doctor.deptTitle,
          coverageLabels: [defaultCoverage(hospital)],
          active: true
        });
      }
      if (!topics.length) return;
      themes.push({
        id: `theme-${hospital.id}-${month}`,
        hospitalId: hospital.id,
        month,
        season: season.season,
        focus: season.focus,
        diseases: season.diseases,
        industries: season.industries,
        image: `assets/themes/theme-${String(month).padStart(2, "0")}.jpg`,
        intro: `本月时令聚焦「${String(season.season).replace(
          /^（.*?）\s*/,
          ""
        )}」。由${hospital.name}专家团队围绕${season.focus}开展企业讲座。`,
        coverageLabels: [...new Set(topics.flatMap((t) => t.coverageLabels))],
        expertIds: [...new Set(topics.map((t) => t.expertId))],
        topics,
        active: true,
        updatedAt: now()
      });
    });
  });
}

function buildSlots() {
  const start = today();
  experts.forEach((expert) => {
    const { leadDays: lead } = dayPolicy(expert);
    const map = {};
    for (let index = 0; index < 120; index += 1) {
      const date = addDays(start, index);
      if (index < lead) continue;
      const weekday = new Date(`${date}T00:00:00+08:00`).getDay();
      if (weekday === 0) continue;
      map[date] = { capacity: 2, remaining: 2 };
    }
    slots[expert.id] = map;
  });
}

buildThemes();
buildSlots();

function expertPublic(expert) {
  return {
    ...expert,
    hospitalName: expert.hospital,
    published: expert.published !== false
  };
}

function themePublic(theme) {
  return {
    ...theme,
    topics: theme.topics.map((topic) => {
      const slot = slots[topic.expertId] || {};
      const headline = Object.entries(slot).find(([, cell]) => cell.remaining > 0);
      return {
        ...topic,
        nearestDate: headline?.[0] || "",
        coverage: topic.coverageLabels?.[0] || ""
      };
    })
  };
}

function seedAppointments() {
  const expert = experts.find((item) => item.hospitalId === "pkuih") || experts[0];
  const hospital = hospitals.find((item) => item.id === expert.hospitalId);
  const date = addDays(today(), 20);
  appointments.push({
    id: "BD-DEMO-001",
    code: "PKU-2026-0001",
    userId: "13800000001",
    orgName: "平安产险北京分公司",
    contactName: "王经理",
    contactPhone: "13800000001",
    email: "wang@example.com",
    serviceType: "讲座",
    hospitalId: hospital.id,
    hospitalName: hospital.name,
    doctorId: expert.id,
    doctorName: expert.name,
    doctorTier: expert.tier,
    tier: expert.tier,
    date,
    activityTheme: "企业员工健康守护专题",
    participants: "企业员工",
    estimatedPeople: 60,
    province: "北京",
    city: "北京",
    venueName: "总部大楼 3 层报告厅",
    address: "北京市海淀区科学院南路 6 号",
    topicId: "",
    topicTitle: "",
    themeMonth: null,
    status: "pending",
    projectOwner: null,
    plan: null,
    clientNote: "",
    adminNote: "",
    internalNote: "",
    source: "client",
    manualSlot: false,
    createdAt: now(),
    updatedAt: now(),
    history: [
      {
        at: now(),
        actor: "王经理",
        action: "提交预约",
        detail: "机构已提交活动需求，等待医院运营接单。"
      }
    ]
  });
}

seedAppointments();

/* ------------------------------ HTTP 工具 ------------------------------ */

function json(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers
  });
  res.end(body);
}

const ok = (res, data = null) => json(res, 200, { code: 0, message: "ok", data });
const fail = (res, status, message, code = "BUSINESS_ERROR") =>
  json(res, status, { code: code, message, data: null });

function readBody(req) {
  return new Promise((resolveBody) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      if (!raw) return resolveBody({});
      try {
        resolveBody(JSON.parse(raw));
      } catch {
        resolveBody({});
      }
    });
  });
}

function parseCookies(req) {
  return Object.fromEntries(
    String(req.headers.cookie || "")
      .split(";")
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const index = item.indexOf("=");
        return [item.slice(0, index), decodeURIComponent(item.slice(index + 1))];
      })
  );
}

function currentSession(req) {
  const sid = parseCookies(req).PKU_MOCK_SID;
  return sid ? sessions.get(sid) || null : null;
}

function requireSession(req, res, role) {
  const session = currentSession(req);
  if (!session) {
    fail(res, 401, "登录已过期，请重新登录。", "UNAUTHORIZED");
    return null;
  }
  if (role && session.role !== role) {
    fail(res, 403, "无权限访问该资源。", "FORBIDDEN");
    return null;
  }
  return session;
}

function requireAdminWrite(req, res) {
  const session = requireSession(req, res, "admin");
  if (!session) return null;
  if (session.role === "viewer" || session.readonly) {
    fail(
      res,
      403,
      "当前为只读账号，仅可查看，不能新增、编辑、保存或停用。",
      "READONLY_ACCOUNT"
    );
    return null;
  }
  return session;
}

function scopeAppointments(session) {
  if (session.role === "client") {
    return appointments.filter((item) => item.userId === session.phone);
  }
  if (session.globalScope) return appointments;
  return appointments.filter((item) => item.hospitalId === session.hospitalId);
}

function scopeDemands(session) {
  if (session.role === "client") {
    return demands.filter((item) => item.userId === session.phone);
  }
  if (session.globalScope) return demands;
  return demands.filter(
    (item) =>
      item.targetType !== "group" && item.targetHospitalId === session.hospitalId
  );
}

function findAppointment(session, id) {
  return scopeAppointments(session).find((item) => item.id === id) || null;
}

function touch(appointment, actor, action, detail, patch = {}) {
  Object.assign(appointment, patch, {
    updatedAt: now(),
    history: [{ at: now(), actor, action, detail }, ...(appointment.history || [])]
  });
  return appointment;
}

/* ------------------------------ 路由 ------------------------------ */

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, X-Request-Id, X-Client-Version, X-Client-Platform, X-WeChat-Version, X-XSRF-TOKEN, Idempotency-Key, Authorization"
  );
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname.replace(PREFIX, "");
  const body = ["POST", "PUT", "PATCH"].includes(req.method)
    ? await readBody(req)
    : {};
  const parts = path.split("/").filter(Boolean);
  const method = req.method;

  try {
    if (path === "/auth/csrf") {
      return json(
        res,
        200,
        { code: 0, message: "ok", data: { token: "mock-csrf-token" } },
        { "Set-Cookie": "XSRF-TOKEN=mock-csrf-token; Path=/; SameSite=Lax" }
      );
    }

    if (path === "/auth/institution/sms-code" && method === "POST") {
      const phone = String(body.phone || "");
      const account = institutionAccounts.find(
        (item) => item.phone === phone && item.active !== false
      );
      if (!account) {
        return fail(res, 403, "该手机号尚未开通机构账号，请联系北大医疗项目组。", "ACCOUNT_NOT_OPEN");
      }
      return ok(res, { sent: true, demoCode: "888888" });
    }

    if (path === "/auth/institution/login" && method === "POST") {
      const phone = String(body.phone || "");
      const account = institutionAccounts.find(
        (item) => item.phone === phone && item.active !== false
      );
      if (!account) {
        return fail(res, 403, "该手机号尚未开通机构账号，请联系北大医疗项目组。", "ACCOUNT_NOT_OPEN");
      }
      if (String(body.code || "") !== "888888") {
        return fail(res, 400, "验证码不正确，演示验证码为 888888。", "CODE_INVALID");
      }
      const sid = randomUUID();
      sessions.set(sid, { role: "client", phone });
      return json(
        res,
        200,
        {
          code: 0,
          message: "ok",
          data: {
            user: account,
            profileCompleted: Boolean(account.email && account.orgName)
          }
        },
        { "Set-Cookie": `PKU_MOCK_SID=${sid}; Path=/; HttpOnly; SameSite=Lax` }
      );
    }

    if (path === "/auth/admin/login" && method === "POST") {
      const account = operatorAccounts.find(
        (item) => item.username === String(body.username || "").trim()
      );
      if (!account || account.password !== body.password) {
        return fail(res, 401, "账号或密码不正确。", "BAD_CREDENTIALS");
      }
      if (account.active === false) {
        return fail(res, 403, "该账号已停用，请联系超级管理员。", "ACCOUNT_DISABLED");
      }
      const sid = randomUUID();
      sessions.set(sid, {
        role: "admin",
        username: account.username,
        name: account.name,
        phone: account.phone,
        hospitalId: account.hospitalId || "",
        adminRole: account.role,
        superadmin: account.role === "superadmin",
        globalScope: ["superadmin", "viewer"].includes(account.role),
        readonly: account.role === "viewer"
      });
      const { password, ...profile } = account;
      return json(
        res,
        200,
        { code: 0, message: "ok", data: { account: profile } },
        { "Set-Cookie": `PKU_MOCK_SID=${sid}; Path=/; HttpOnly; SameSite=Lax` }
      );
    }

    if (path === "/auth/session" && method === "GET") {
      const session = currentSession(req);
      // 匿名访问返回 200 + role=null，避免浏览器控制台出现无意义的 401。
      if (!session) return ok(res, { role: null });
      if (session.role === "client") {
        const account = institutionAccounts.find(
          (item) => item.phone === session.phone
        );
        return ok(res, {
          role: "client",
          user: account,
          profileCompleted: Boolean(account?.email && account?.orgName)
        });
      }
      const account = operatorAccounts.find(
        (item) => item.username === session.username
      );
      const { password, ...profile } = account || {};
      return ok(res, { role: "admin", admin: profile });
    }

    if (path === "/auth/logout" && method === "POST") {
      const sid = parseCookies(req).PKU_MOCK_SID;
      if (sid) sessions.delete(sid);
      return ok(res);
    }

    if (path === "/institution/profile" && method === "PATCH") {
      const session = requireSession(req, res, "client");
      if (!session) return;
      const account = institutionAccounts.find(
        (item) => item.phone === session.phone
      );
      Object.assign(account, body, { phone: account.phone });
      return ok(res, account);
    }

    if (path === "/bootstrap" && method === "GET") {
      const slotMap = Object.fromEntries(
        Object.entries(slots).map(([expertId, map]) => [
          expertId,
          Object.entries(map).map(([date, cell]) => ({
            expertId,
            date,
            capacity: cell.capacity,
            remaining: cell.remaining
          }))
        ])
      );
      return ok(res, {
        hospitals,
        experts: experts.map(expertPublic),
        themes: themes.map(themePublic),
        seasonal,
        slots: slotMap
      });
    }

    if (path === "/hospitals" && method === "GET") return ok(res, hospitals);
    if (path === "/experts" && method === "GET") {
      return ok(res, experts.filter((item) => item.published !== false));
    }
    if (parts[0] === "experts" && parts[1] && method === "GET") {
      const expert = experts.find((item) => item.id === parts[1]);
      return expert ? ok(res, expertPublic(expert)) : fail(res, 404, "专家不存在。");
    }
    if (path === "/themes" && method === "GET") {
      const hospitalId = url.searchParams.get("hospitalId");
      const list = themes.filter(
        (item) => !hospitalId || item.hospitalId === hospitalId
      );
      return ok(res, list.map(themePublic));
    }
    if (parts[0] === "themes" && parts[1] && method === "GET") {
      const theme = themes.find((item) => item.id === parts[1]);
      return theme ? ok(res, themePublic(theme)) : fail(res, 404, "主题不存在。");
    }

    if (path === "/slots" && method === "GET") {
      return ok(res, slots);
    }

    if (path === "/slots/batch" && method === "PUT") {
      const session = requireAdminWrite(req, res);
      if (!session) return;
      const rows = Array.isArray(body.slots) ? body.slots : [];
      for (const { expertId, date, capacity } of rows) {
        const expert = experts.find((item) => item.id === expertId);
        if (!expert) {
          return fail(res, 404, `专家 ${expertId || ""} 不存在。`);
        }
        if (!session.globalScope && expert.hospitalId !== session.hospitalId) {
          return fail(res, 403, "无权修改其他医院的专家号源。");
        }
        const capacityValue = Number(capacity);
        if (!Number.isInteger(capacityValue) || capacityValue < 0) {
          return fail(res, 400, "号源数量必须为大于等于 0 的整数。");
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) {
          return fail(res, 400, "号源日期格式必须为 YYYY-MM-DD。");
        }
        if (date < addDays(today(), dayPolicy(expert).leadDays)) {
          return fail(
            res,
            409,
            "号源日期早于该专家当前预约提前期。",
            "LEAD_DAYS_INVALID"
          );
        }
        const booked = appointments.filter(
          (item) =>
            item.doctorId === expertId &&
            item.date === date &&
            !["cancelled"].includes(item.status)
        ).length;
        if (capacityValue < booked) {
          return fail(
            res,
            409,
            `该日已有 ${booked} 个预约，号源数量不能低于已预约数。`,
            "CAPACITY_BELOW_BOOKED"
          );
        }
      }
      rows.forEach(({ expertId, date, capacity }) => {
        const booked = appointments.filter(
          (item) =>
            item.doctorId === expertId &&
            item.date === date &&
            !["cancelled"].includes(item.status)
        ).length;
        const next = Number(capacity);
        slots[expertId] = slots[expertId] || {};
        slots[expertId][date] = {
          capacity: next,
          remaining: Math.max(0, next - booked)
        };
      });
      return ok(res, { slots });
    }

    if (path === "/appointments" && method === "GET") {
      const session = requireSession(req, res);
      if (!session) return;
      return ok(res, scopeAppointments(session));
    }

    if (path === "/appointments" && method === "POST") {
      const session = requireSession(req, res, "client");
      if (!session) return;
      const account = institutionAccounts.find(
        (item) => item.phone === session.phone
      );
      const expert = experts.find((item) => item.id === body.doctorId);
      if (!expert) return fail(res, 400, "请选择可预约专家。", "EXPERT_REQUIRED");
      if (!body.date) return fail(res, 400, "请选择可预约日期。", "DATE_REQUIRED");
      if (
        !body.demandId &&
        body.date < addDays(today(), dayPolicy(expert).leadDays)
      ) {
        return fail(
          res,
          409,
          "所选日期早于该专家预约提前期。",
          "LEAD_DAYS_INVALID"
        );
      }
      const cell = slots[expert.id]?.[body.date];
      if (!body.demandId && (!cell || cell.remaining <= 0)) {
        return fail(res, 409, "所选日期号源已约满，请重新选择。", "SLOT_FULL");
      }
      const hospital = hospitals.find((item) => item.id === body.hospitalId);
      const appointment = {
        id: `BD-${Date.now()}`,
        code: `PKU-2026-${String(appointments.length + 1).padStart(4, "0")}`,
        userId: session.phone,
        orgName: account.orgName,
        contactName: account.name,
        contactPhone: account.contactPhone || account.phone,
        email: account.email,
        status: "pending",
        projectOwner: null,
        plan: null,
        adminNote: "",
        internalNote: "",
        source: body.demandId ? "demand" : "client",
        manualSlot: Boolean(body.demandId || body.manualSlot),
        createdAt: now(),
        updatedAt: now(),
        history: [
          {
            at: now(),
            actor: account.name,
            action: "提交预约",
            detail: "机构已提交活动需求，等待医院运营接单。"
          }
        ],
        ...body,
        hospitalName: hospital?.name || body.hospitalName || "",
        doctorName: expert.name,
        tier: expert.tier,
        doctorTier: expert.tier,
        leadDays: dayPolicy(expert).leadDays,
        cancelDays: dayPolicy(expert).cancelDays
      };
      if (body.demandId) {
        const demand = demands.find((item) => item.id === body.demandId);
        if (demand) {
          demand.status = "converted";
          demand.convertedAppointmentId = appointment.id;
        }
      } else if (cell) {
        cell.remaining = Math.max(0, cell.remaining - 1);
      }
      appointments.unshift(appointment);
      return ok(res, appointment);
    }

    if (parts[0] === "appointments" && parts[1]) {
      const session = requireSession(req, res);
      if (!session) return;
      const appointment = findAppointment(session, parts[1]);
      if (!appointment) return fail(res, 404, "预约不存在。", "NOT_FOUND");
      const action = parts[2];
      if (action && session.role === "admin" && session.readonly) {
        return fail(
          res,
          403,
          "当前为只读账号，仅可查看，不能处理预约。",
          "READONLY_ACCOUNT"
        );
      }

      if (!action && method === "GET") return ok(res, appointment);

      if (action === "accept" && method === "POST") {
        if (appointment.status !== "pending") {
          return fail(res, 409, "该预约已被接单。", "STATUS_INVALID");
        }
        return ok(
          res,
          touch(appointment, session.name, "接单", `${session.name} 已接单。`, {
            status: "planning",
            projectOwner: {
              username: session.username,
              name: session.name,
              phone: session.phone
            },
            acceptedAt: now()
          })
        );
      }

      if (action === "plan" && method === "PUT") {
        const { draft, ...plan } = body;
        return ok(
          res,
          touch(
            appointment,
            session.name,
            draft ? "保存方案草稿" : "提交方案",
            draft ? "院方已保存方案草稿。" : "院方已提交方案，等待机构确认。",
            {
              plan: { ...plan, updatedAt: now() },
              planUpdatedAt: now(),
              status: draft ? appointment.status : "review"
            }
          )
        );
      }

      if (action === "confirm" && method === "POST") {
        if (appointment.status !== "review") {
          return fail(res, 409, "当前方案无需确认。", "STATUS_INVALID");
        }
        return ok(
          res,
          touch(appointment, session.name, "确认方案", "机构已确认最终方案。", {
            status: "confirmed",
            confirmedAt: now()
          })
        );
      }

      if (action === "revisions" && method === "POST") {
        return ok(
          res,
          touch(appointment, session.name, "申请修改", String(body.feedback || ""), {
            status: "revision",
            clientNote: String(body.feedback || ""),
            revisionRequestedAt: now()
          })
        );
      }

      if (action === "location" && method === "PATCH") {
        const wasConfirmed = appointment.status === "confirmed";
        return ok(
          res,
          touch(appointment, session.name, "更新地址", "机构更新了活动地址。", {
            ...body,
            status: wasConfirmed ? "review" : appointment.status
          })
        );
      }

      if (action === "cancel" && method === "POST") {
        const days = Math.round(
          (new Date(appointment.date) - new Date(today())) / 86400000
        );
        const expert = experts.find(
          (item) => item.id === appointment.doctorId
        );
        const rule = Number.isInteger(Number(appointment.cancelDays))
          ? Math.max(0, Number(appointment.cancelDays))
          : dayPolicy(expert || { tier: appointment.tier }).cancelDays;
        if (days < rule) {
          return fail(res, 409, `需至少提前 ${rule} 天取消。`, "CANCEL_WINDOW");
        }
        if (!appointment.manualSlot && slots[appointment.doctorId]?.[appointment.date]) {
          slots[appointment.doctorId][appointment.date].remaining += 1;
        }
        return ok(
          res,
          touch(appointment, session.name, "取消预约", String(body.reason || ""), {
            status: "cancelled",
            cancelReason: String(body.reason || ""),
            cancelledAt: now()
          })
        );
      }

      if (action === "complete" && method === "POST") {
        return ok(
          res,
          touch(appointment, session.name, "标记完成", "院方已标记活动完成。", {
            status: "completed",
            completedAt: now()
          })
        );
      }

      if (action === "internal-note" && method === "PATCH") {
        return ok(
          res,
          touch(appointment, session.name, "更新内部备注", "院方更新内部备注。", {
            internalNote: String(body.note || "")
          })
        );
      }
    }

    if (path === "/demands" && method === "GET") {
      const session = requireSession(req, res);
      if (!session) return;
      return ok(res, scopeDemands(session));
    }

    if (path === "/demands" && method === "POST") {
      const session = requireSession(req, res, "client");
      if (!session) return;
      const targetHospital = hospitals.find(
        (hospital) =>
          hospital.active !== false &&
          hospital.id === String(body.targetHospitalId || "")
      );
      if (!targetHospital) {
        return fail(res, 400, "请选择目标医院。", "TARGET_HOSPITAL_REQUIRED");
      }
      const account = institutionAccounts.find(
        (item) => item.phone === session.phone
      );
      const demand = {
        id: `RQ-${Date.now()}`,
        code: `REQ-2026-${String(demands.length + 1).padStart(4, "0")}`,
        userId: session.phone,
        orgName: account.orgName,
        contactName: account.name,
        contactPhone: account.contactPhone || account.phone,
        email: account.email,
        status: "pending",
        matched: null,
        convertedAppointmentId: "",
        contactNote: "",
        createdAt: now(),
        updatedAt: now(),
        ...body,
        targetType: "hospital",
        targetHospitalId: targetHospital.id,
        targetHospitalName: targetHospital.name
      };
      demands.unshift(demand);
      return ok(res, demand);
    }

    if (parts[0] === "demands" && parts[1]) {
      const session = requireSession(req, res);
      if (!session) return;
      const demand = scopeDemands(session).find((item) => item.id === parts[1]);
      if (!demand) return fail(res, 404, "需求不存在。", "NOT_FOUND");
      const action = parts[2];
      if (
        ["contact", "match", "close"].includes(action) &&
        session.role !== "admin"
      ) {
        return fail(res, 403, "当前账号无权处理该需求。", "FORBIDDEN");
      }
      if (action === "cancel" && session.role !== "client") {
        return fail(res, 403, "仅机构账号可取消提需。", "FORBIDDEN");
      }
      if (action && session.role === "admin" && session.readonly) {
        return fail(
          res,
          403,
          "当前为只读账号，仅可查看，不能处理提需。",
          "READONLY_ACCOUNT"
        );
      }
      if (
        ["contact", "match", "close"].includes(action) &&
        demand.status === "cancelled"
      ) {
        return fail(
          res,
          409,
          "已取消的提需单不能继续处理。",
          "DEMAND_CANCELLED"
        );
      }
      if (!action && method === "GET") return ok(res, demand);
      if (action === "contact" && method === "POST") {
        return ok(
          res,
          Object.assign(demand, {
            status: "contacted",
            contactNote: String(body.note || ""),
            contactedAt: now(),
            operator: { name: session.name, phone: session.phone },
            updatedAt: now()
          })
        );
      }
      if (action === "match" && method === "POST") {
        return ok(
          res,
          Object.assign(demand, {
            status: "matched",
            matched: body,
            matchedAt: now(),
            updatedAt: now()
          })
        );
      }
      if (action === "cancel" && method === "POST") {
        if (demand.status === "closed") {
          return fail(
            res,
            409,
            "已关闭的提需单不能取消。",
            "DEMAND_CLOSED"
          );
        }
        if (demand.status === "cancelled") return ok(res, demand);
        return ok(
          res,
          Object.assign(demand, {
            status: "cancelled",
            cancelReason: String(body.reason || ""),
            cancelledBy: {
              role: "client",
              phone: session.phone,
              name: session.name
            },
            cancelledAt: now(),
            updatedAt: now()
          })
        );
      }
      if (action === "close" && method === "POST") {
        return ok(
          res,
          Object.assign(demand, {
            status: "closed",
            contactNote: String(body.reason || demand.contactNote || ""),
            updatedAt: now()
          })
        );
      }
    }

    if (path === "/plan-templates" && method === "GET") {
      return ok(res, templates);
    }
    if (path === "/plan-templates" && method === "POST") {
      const session = requireAdminWrite(req, res);
      if (!session) return;
      const template = { ...body, id: body.id || `TPL-${Date.now()}`, active: true };
      templates.unshift(template);
      return ok(res, template);
    }
    if (parts[0] === "plan-templates" && parts[1]) {
      if (["PUT", "DELETE"].includes(method)) {
        const session = requireAdminWrite(req, res);
        if (!session) return;
      }
      const index = templates.findIndex((item) => item.id === parts[1]);
      if (index < 0) return fail(res, 404, "模版不存在。");
      if (method === "PUT") {
        templates[index] = { ...templates[index], ...body };
        return ok(res, templates[index]);
      }
      if (method === "DELETE") {
        templates.splice(index, 1);
        return ok(res);
      }
    }

    if (path === "/marketing/posters" && method === "GET") return ok(res, posters);
    if (path === "/marketing/posters" && method === "POST") {
      const session = requireAdminWrite(req, res);
      if (!session) return;
      const poster = { ...body, id: body.id || `POSTER-${Date.now()}` };
      posters.unshift(poster);
      return ok(res, poster);
    }
    if (parts[0] === "marketing" && parts[1] === "posters" && parts[2]) {
      if (["PUT", "DELETE"].includes(method)) {
        const session = requireAdminWrite(req, res);
        if (!session) return;
      }
      const index = posters.findIndex((item) => item.id === parts[2]);
      if (index < 0) return fail(res, 404, "海报不存在。");
      if (method === "PUT") {
        posters[index] = { ...posters[index], ...body };
        return ok(res, posters[index]);
      }
      if (method === "DELETE") {
        posters.splice(index, 1);
        return ok(res);
      }
    }

    if (path === "/notifications" && method === "GET") return ok(res, notifications);
    if (path === "/notifications" && method === "POST") {
      const record = { ...body, id: `NTF-${Date.now()}`, createdAt: now() };
      notifications.unshift(record);
      return ok(res, record);
    }

    if (path === "/admin/experts" && method === "GET") return ok(res, experts);
    if (path === "/admin/experts" && method === "POST") {
      const session = requireAdminWrite(req, res);
      if (!session) return;
      const baseTier = body.tier || "specialist";
      const candidate = {
        ...dayPolicy({ tier: baseTier }),
        tier: baseTier,
        ...body
      };
      const policyError = dayPolicyError(candidate);
      if (policyError) return fail(res, 400, policyError, "EXPERT_POLICY_INVALID");
      const expert = {
        ...candidate,
        ...dayPolicy(candidate),
        id: body.id || `doctor-${Date.now()}`,
        published: body.published !== false
      };
      experts.unshift(expert);
      return ok(res, expert);
    }
    if (parts[0] === "admin" && parts[1] === "experts" && parts[2]) {
      if (["PATCH", "DELETE"].includes(method)) {
        const session = requireAdminWrite(req, res);
        if (!session) return;
      }
      const expert = experts.find((item) => item.id === parts[2]);
      if (!expert) return fail(res, 404, "专家不存在。");
      if (method === "PATCH") {
        const candidate = { ...expert, ...body };
        const policyError = dayPolicyError(candidate);
        if (policyError) {
          return fail(res, 400, policyError, "EXPERT_POLICY_INVALID");
        }
        Object.assign(expert, body, dayPolicy(candidate));
        return ok(res, expert);
      }
      if (method === "DELETE") {
        expert.published = false;
        return ok(res);
      }
    }

    if (path === "/admin/hospitals" && method === "GET") return ok(res, hospitals);
    if (path === "/admin/hospitals" && method === "POST") {
      const session = requireAdminWrite(req, res);
      if (!session) return;
      const hospital = { ...body, id: body.id || `hospital-${Date.now()}` };
      hospitals.push(hospital);
      return ok(res, hospital);
    }
    if (parts[0] === "admin" && parts[1] === "hospitals" && parts[2]) {
      if (["PATCH", "PUT", "POST"].includes(method)) {
        const session = requireAdminWrite(req, res);
        if (!session) return;
      }
      const hospital = hospitals.find((item) => item.id === parts[2]);
      if (!hospital) return fail(res, 404, "医院不存在。");
      if (parts[3] === "themes" && parts[4]) {
        const month = Number(parts[4]);
        const index = themes.findIndex(
          (item) => item.hospitalId === hospital.id && item.month === month
        );
        const payload = {
          ...body,
          id: `theme-${hospital.id}-${month}`,
          hospitalId: hospital.id,
          month,
          updatedAt: now()
        };
        if (index >= 0) themes[index] = payload;
        else themes.push(payload);
        return ok(res, payload);
      }
      if (method === "PATCH") {
        Object.assign(hospital, body);
        return ok(res, hospital);
      }
    }

    if (path === "/admin/institution-accounts" && method === "GET") {
      return ok(res, institutionAccounts);
    }
    if (path === "/admin/institution-accounts" && method === "POST") {
      const session = requireAdminWrite(req, res);
      if (!session) return;
      const account = { ...body, active: body.active !== false };
      institutionAccounts.unshift(account);
      return ok(res, account);
    }
    if (parts[0] === "admin" && parts[1] === "institution-accounts" && parts[2]) {
      if (["PATCH", "PUT"].includes(method)) {
        const session = requireAdminWrite(req, res);
        if (!session) return;
      }
      const index = institutionAccounts.findIndex(
        (item) => item.phone === decodeURIComponent(parts[2])
      );
      if (index < 0) return fail(res, 404, "机构账号不存在。");
      if (method === "PATCH") {
        institutionAccounts[index] = {
          ...institutionAccounts[index],
          ...body,
          phone: body.phone || institutionAccounts[index].phone
        };
        return ok(res, institutionAccounts[index]);
      }
    }

    if (path === "/admin/operator-accounts" && method === "GET") {
      return ok(
        res,
        operatorAccounts.map(({ password, ...rest }) => rest)
      );
    }
    if (path === "/admin/operator-accounts" && method === "POST") {
      const session = requireAdminWrite(req, res);
      if (!session) return;
      const account = {
        ...body,
        active: body.active !== false,
        role: ["superadmin", "viewer", "operator"].includes(body.role)
          ? body.role
          : "operator"
      };
      operatorAccounts.push(account);
      const { password, ...rest } = account;
      return ok(res, rest);
    }
    if (parts[0] === "admin" && parts[1] === "operator-accounts" && parts[2]) {
      if (["PATCH", "PUT"].includes(method)) {
        const session = requireAdminWrite(req, res);
        if (!session) return;
      }
      const account = operatorAccounts.find(
        (item) => item.username === decodeURIComponent(parts[2])
      );
      if (!account) return fail(res, 404, "账号不存在。");
      if (method === "PATCH") Object.assign(account, body);
      const { password, ...rest } = account;
      return ok(res, rest);
    }

    if (path === "/files/presign" && method === "POST") {
      return ok(res, {
        fileId: `file-${Date.now()}`,
        uploadUrl: `${url.origin}/mock-upload/${Date.now()}-${encodeURIComponent(body.fileName || "file")}`,
        method: "PUT",
        headers: { "Content-Type": body.contentType || "application/octet-stream" },
        publicUrl: ""
      });
    }

    return fail(res, 404, `未实现的接口：${method} ${path}`, "NOT_IMPLEMENTED");
  } catch (error) {
    console.error(error);
    return fail(res, 500, "服务端异常。", "SERVER_ERROR");
  }
});

server.listen(PORT, () => {
  console.log(`Mock API listening on http://localhost:${PORT}${PREFIX}`);
  console.log(
    "机构登录 13800000001 / 888888；院方 admin|pkuih|observer / pkuih2026"
  );
});
