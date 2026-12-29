/**
 * 生产环境数据仓库（VITE_API_MODE=api 时启用）。
 *
 * 约定：服务端是业务真相，前端只做展示缓存。
 * - 读取：一次 bootstrap / 列表拉取，写入 Pinia 的本地响应式缓存。
 * - 写入：调用接口 → 以服务端返回值覆盖本地缓存 → 页面 computed 自动更新。
 * 因此后端不需要复刻前端筛选、排序、聚合逻辑，只需保证资源归属与状态机正确。
 *
 * 页面层不直接引用本文件，统一通过 stores/session|catalog|booking 调用，
 * 便于后续把“写后刷新”升级为乐观更新而不影响 UI。
 */
import {
  adminApi,
  appointmentApi,
  authApi,
  catalogApi,
  contentApi,
  demandApi
} from "@/services/api";
import { camelize, listOf, unwrap } from "@/services/mappers";

export function failure(error) {
  return {
    ok: false,
    message:
      error?.message || "网络异常，请检查网络后重试。",
    code: error?.code || "NETWORK_ERROR",
    status: error?.status || 0,
    requestId: error?.requestId || ""
  };
}

async function call(task) {
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    if (error?.code === "API_MODE_DISABLED") throw error;
    return failure(error);
  }
}

function entity(payload) {
  return camelize(unwrap(payload) || null);
}

function entities(payload) {
  return camelize(listOf(payload));
}

/* =============================== 认证 =============================== */

export const remoteAuth = {
  session() {
    return call(async () => {
      const payload = await authApi.session();
      const data = entity(payload) || {};
      const role = data.role || (data.admin ? "admin" : data.user ? "client" : "");
      return {
        role,
        user: data.user || data.client || null,
        admin: data.admin || data.operator || null,
        profileCompleted: Boolean(
          data.profileCompleted ?? data.user?.profileCompleted
        )
      };
    });
  },

  sendCode(phone) {
    return call(() => authApi.sendInstitutionCode(phone));
  },

  loginClient(phone, code) {
    return call(async () => {
      const payload = await authApi.loginInstitution({ phone, code });
      const data = entity(payload) || {};
      const user = data.user || data.profile || data;
      return {
        user,
        profileCompleted: Boolean(
          data.profileCompleted ?? user?.profileCompleted
        )
      };
    });
  },

  loginAdmin(username, password) {
    return call(async () => {
      const payload = await authApi.loginAdmin({ username, password });
      const data = entity(payload) || {};
      return { account: data.account || data.admin || data };
    });
  },

  logout() {
    return call(() => authApi.logout());
  },

  updateProfile(patch) {
    return call(async () => {
      const payload = await authApi.updateProfile(patch);
      return { profile: entity(payload) || patch };
    });
  },

  saveAdminAccount(draft) {
    return call(async () => {
      const payload = await adminApi.saveOperator(draft);
      return { account: entity(payload) || draft };
    });
  },

  saveInstitutionAccount(draft) {
    return call(async () => {
      const payload = await adminApi.saveInstitution(draft);
      return { account: entity(payload) || draft };
    });
  }
};

/* =============================== 目录 =============================== */

/**
 * 号源归一化为 { capacity, remaining } 两张表：
 * capacity  expertId -> { date: 总量 }
 * remaining expertId -> { date: 剩余可约 }
 * 服务端若直接返回 remaining（推荐），前端不再基于本地预约数推算，
 * 避免机构端只看到自己的预约导致余量计算错误。
 */
function normalizeSlots(raw) {
  const capacity = {};
  const remaining = {};
  const push = (expertId, date, item) => {
    if (!expertId || !date) return;
    const total = Number(item.capacity ?? item.total ?? 0);
    const left =
      item.remaining != null
        ? Number(item.remaining)
        : Math.max(0, total - Number(item.booked ?? item.bookedCount ?? 0));
    capacity[expertId] = capacity[expertId] || {};
    remaining[expertId] = remaining[expertId] || {};
    capacity[expertId][date] = total;
    remaining[expertId][date] = left;
  };

  if (!raw) return { capacity, remaining };
  if (Array.isArray(raw)) {
    raw.forEach((row) => {
      const item = camelize(row);
      push(item.expertId || item.doctorId, item.date || item.day, item);
    });
    return { capacity, remaining };
  }

  const map = camelize(raw);
  Object.entries(map).forEach(([expertId, value]) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach((row) => {
        const item = camelize(row);
        push(expertId, item.date || item.day, item);
      });
      return;
    }
    const days = value.days || value.dates || value.slots;
    if (days && typeof days === "object" && !Array.isArray(days)) {
      Object.entries(days).forEach(([date, cell]) => {
        if (cell && typeof cell === "object") push(expertId, date, cell);
        else {
          capacity[expertId] = capacity[expertId] || {};
          remaining[expertId] = remaining[expertId] || {};
          capacity[expertId][date] = Number(cell) || 0;
          remaining[expertId][date] = Number(cell) || 0;
        }
      });
      return;
    }
    Object.entries(value).forEach(([date, cell]) => {
      if (cell && typeof cell === "object") push(expertId, date, cell);
      else {
        capacity[expertId] = capacity[expertId] || {};
        remaining[expertId] = remaining[expertId] || {};
        capacity[expertId][date] = Number(cell) || 0;
        remaining[expertId][date] = Number(cell) || 0;
      }
    });
  });
  return { capacity, remaining };
}

export const remoteCatalog = {
  bootstrap() {
    return call(async () => {
      const payload = await catalogApi.bootstrap();
      const data = entity(payload) || {};
      const slots = normalizeSlots(data.slots);
      return {
        hospitals: entities(data.hospitals),
        experts: entities(data.experts),
        themes: entities(data.themes),
        seasonal: entities(data.seasonal),
        slots: slots.capacity,
        slotRemaining: slots.remaining,
        cities: data.cities || null
      };
    });
  },

  saveSlots(drafts) {
    return call(async () => {
      const rows = Object.entries(drafts || {}).flatMap(
        ([expertId, dateMap]) =>
          Object.entries(dateMap || {}).map(([date, capacity]) => ({
            expertId,
            date,
            capacity: Number(capacity) || 0
          }))
      );
      const payload = await catalogApi.saveSlots({ slots: rows });
      const slots = normalizeSlots(entity(payload)?.slots ?? payload);
      return { slots: slots.capacity, slotRemaining: slots.remaining };
    });
  },

  saveExpert(draft) {
    return call(async () => {
      const payload = draft.id
        ? await adminApi.updateExpert(draft.id, draft)
        : await adminApi.createExpert(draft);
      return { expert: entity(payload) || camelize(draft) };
    });
  },

  saveTheme(themeDraft) {
    return call(async () => {
      const payload = await adminApi.saveTheme(
        themeDraft.hospitalId,
        themeDraft.month,
        themeDraft
      );
      return { theme: entity(payload) || camelize(themeDraft) };
    });
  },

  saveHospital(draft) {
    return call(async () => {
      const payload = draft.id
        ? await adminApi.updateHospital(draft.id, draft)
        : await adminApi.createHospital(draft);
      return { hospital: entity(payload) || camelize(draft) };
    });
  }
};

/* =============================== 预约 / 提需 =============================== */

const APPOINTMENT_ACTIONS = {
  accept: (id) => appointmentApi.accept(id),
  plan: (id, payload) => appointmentApi.savePlan(id, payload),
  confirm: (id) => appointmentApi.confirm(id),
  revision: (id, payload) =>
    appointmentApi.requestRevision(id, payload?.feedback ?? payload),
  location: (id, payload) => appointmentApi.updateLocation(id, payload),
  cancel: (id, payload) =>
    appointmentApi.cancel(id, payload?.reason ?? payload),
  complete: (id) => appointmentApi.complete(id),
  internalNote: (id, payload) =>
    appointmentApi.saveInternalNote(id, payload?.note ?? payload)
};

const DEMAND_ACTIONS = {
  contact: (id, payload) => demandApi.contact(id, payload),
  match: (id, payload) => demandApi.match(id, payload),
  cancel: (id, payload) => demandApi.cancel(id, payload?.reason ?? payload),
  close: (id, payload) => demandApi.close(id, payload?.reason ?? payload)
};

export const remoteBooking = {
  list() {
    return call(async () => {
      const required = await Promise.all([
        appointmentApi.list(),
        demandApi.list()
      ]);
      // 模版 / 海报 / 通知属于辅助数据，权限不足或接口未上线时不应阻断主流程。
      const optional = await Promise.allSettled([
        contentApi.templates(),
        contentApi.posters(),
        contentApi.notifications()
      ]);
      const [templates, posters, notifications] = optional.map((item) =>
        item.status === "fulfilled" ? item.value : []
      );
      return {
        appointments: entities(required[0]),
        demands: entities(required[1]),
        planTemplates: entities(templates),
        posters: entities(posters),
        notifications: entities(notifications)
      };
    });
  },

  createAppointment(draft) {
    return call(async () => {
      const payload = await appointmentApi.create(camelize(draft));
      return { appointment: entity(payload) };
    });
  },

  appointment(id, action, payload) {
    return call(async () => {
      const handler = APPOINTMENT_ACTIONS[action];
      if (!handler) {
        return { appointment: null, skipped: true };
      }
      const result = await handler(id, payload);
      return { appointment: entity(result) };
    });
  },

  createDemand(draft) {
    return call(async () => {
      const payload = await demandApi.create(camelize(draft));
      return { demand: entity(payload) };
    });
  },

  /**
   * 基于已匹配提需生成正式预约。
   * 服务端应在同一事务内写入预约并回写 demand.convertedAppointmentId，
   * 避免出现“预约已建、提需仍待处理”的中间态。
   */
  convertDemand(demandId, draft) {
    return call(async () => {
      const payload = await appointmentApi.create({
        ...camelize(draft),
        demandId,
        manualSlot: true
      });
      return { appointment: entity(payload) };
    });
  },

  demand(id, action, payload) {
    return call(async () => {
      const handler = DEMAND_ACTIONS[action];
      if (!handler) return { demand: null, skipped: true };
      const result = await handler(id, payload);
      return { demand: entity(result) };
    });
  },

  saveTemplate(draft) {
    return call(async () => {
      const payload = await contentApi.saveTemplate(camelize(draft));
      return { template: entity(payload) || camelize(draft) };
    });
  },

  removeTemplate(id) {
    return call(() => contentApi.removeTemplate(id));
  },

  savePoster(draft) {
    return call(async () => {
      const payload = await contentApi.savePoster(camelize(draft));
      return { poster: entity(payload) || camelize(draft) };
    });
  },

  removePoster(id) {
    return call(() => contentApi.removePoster(id));
  },

  markPushCopied(payload) {
    return call(() => contentApi.markNotificationSent(camelize(payload)));
  }
};
