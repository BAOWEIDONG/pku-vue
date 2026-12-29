import { computed, ref } from "vue";
import { defineStore } from "pinia";
import {
  APPOINTMENT_STATUS,
  ATTACHMENT_LIMIT_BYTES,
  DEMAND_STATUS,
  STORAGE_KEYS
} from "@/constants";
import { readStorage, writeStorage } from "@/repositories/storage";
import { daysBetween, isoDate, startOfDay, uid } from "@/utils/date";
import { supportsService, tierMeta } from "@/utils/coverage";
import { appointmentCancelDays, expertCancelDays } from "@/utils/expert";
import {
  dataUrlByteSize,
  POSTER_IMAGE_MAX_BYTES
} from "@/utils/image";
import { useCatalogStore } from "./catalog";
import { useSessionStore } from "./session";
import { useUiStore } from "./ui";
import { isApiMode } from "@/config/runtime";
import { remoteBooking } from "@/repositories/remote";

const ACTIVE_APPOINTMENT_STATUS = new Set([
  "pending",
  "planning",
  "review",
  "revision",
  "confirmed",
  "completed"
]);

export const useBookingStore = defineStore("booking", () => {
  const appointments = ref(readStorage(STORAGE_KEYS.appointments, []));
  const demands = ref(readStorage(STORAGE_KEYS.demands, []));
  const planTemplates = ref(readStorage(STORAGE_KEYS.planTemplates, []));
  const pushCopies = ref(readStorage(STORAGE_KEYS.pushCopies, []));
  const posters = ref(readStorage(STORAGE_KEYS.posters, []));
  const operationLogs = ref(readStorage(STORAGE_KEYS.operationLogs, []));
  const notifications = ref(readStorage(STORAGE_KEYS.notifications, []));

  const clientAppointments = computed(() => {
    const session = useSessionStore();
    return appointments.value
      .filter((item) => item.userId === session.currentUser?.phone)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });

  const clientDemands = computed(() => {
    const session = useSessionStore();
    return demands.value
      .filter((item) => item.userId === session.currentUser?.phone)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });

  function persist() {
    writeStorage(STORAGE_KEYS.appointments, appointments.value);
    writeStorage(STORAGE_KEYS.demands, demands.value);
    writeStorage(STORAGE_KEYS.planTemplates, planTemplates.value);
    writeStorage(STORAGE_KEYS.pushCopies, pushCopies.value);
    writeStorage(STORAGE_KEYS.posters, posters.value);
    writeStorage(STORAGE_KEYS.operationLogs, operationLogs.value);
    writeStorage(STORAGE_KEYS.notifications, notifications.value);
  }

  function upsertAppointment(next) {
    if (!next?.id) return null;
    const exists = appointments.value.some((item) => item.id === next.id);
    appointments.value = exists
      ? appointments.value.map((item) =>
          item.id === next.id ? { ...item, ...next } : item
        )
      : [next, ...appointments.value];
    persist();
    return next;
  }

  function upsertDemand(next) {
    if (!next?.id) return null;
    const exists = demands.value.some((item) => item.id === next.id);
    demands.value = exists
      ? demands.value.map((item) =>
          item.id === next.id ? { ...item, ...next } : item
        )
      : [next, ...demands.value];
    persist();
    return next;
  }

  /** API 模式：以服务端返回的资源列表刷新本地缓存。 */
  async function hydrateApi() {
    if (!isApiMode()) return { ok: true };
    const result = await remoteBooking.list();
    if (!result.ok) return result;
    const data = result.data || {};
    if (Array.isArray(data.appointments)) appointments.value = data.appointments;
    if (Array.isArray(data.demands)) demands.value = data.demands;
    if (Array.isArray(data.planTemplates)) {
      planTemplates.value = data.planTemplates;
    }
    if (Array.isArray(data.posters)) posters.value = data.posters;
    if (Array.isArray(data.notifications)) {
      notifications.value = data.notifications;
    }
    persist();
    return { ok: true };
  }

  async function remoteAppointmentAction(id, action, payload) {
    const result = await remoteBooking.appointment(id, action, payload);
    if (!result.ok) return result;
    const updated = result.data?.appointment;
    if (updated?.id) upsertAppointment(updated);
    else await hydrateApi();
    return { ok: true, appointment: updated || appointmentById(id) };
  }

  async function remoteDemandAction(id, action, payload) {
    const result = await remoteBooking.demand(id, action, payload);
    if (!result.ok) return result;
    const updated = result.data?.demand;
    if (updated?.id) upsertDemand(updated);
    else await hydrateApi();
    return { ok: true, demand: updated || demandById(id) };
  }

  function logOperation(action, detail, meta = {}) {
    const session = useSessionStore();
    const actor = session.currentAdmin
      ? {
          username: session.currentAdmin.username,
          name: session.currentAdmin.name,
          role: session.currentAdmin.role,
          hospitalId: session.currentAdmin.hospitalId || ""
        }
      : session.currentUser
        ? {
            username: session.currentUser.phone,
            name: session.currentUser.name,
            role: "client",
            hospitalId: ""
          }
        : null;
    operationLogs.value = [
      {
        id: uid("LOG"),
        action,
        detail: String(detail || ""),
        actor,
        entityType: meta.entityType || "",
        entityId: meta.entityId || "",
        hospitalId: meta.hospitalId || actor?.hospitalId || "",
        at: new Date().toISOString()
      },
      ...operationLogs.value
    ].slice(0, 500);
    writeStorage(STORAGE_KEYS.operationLogs, operationLogs.value);
  }

  function notify(userId, text, appointmentId = "") {
    notifications.value = [
      {
        id: uid("NTF"),
        userId,
        text,
        appointmentId,
        read: false,
        at: new Date().toISOString()
      },
      ...notifications.value
    ].slice(0, 200);
    writeStorage(STORAGE_KEYS.notifications, notifications.value);
  }

  function appointmentById(id) {
    return appointments.value.find((item) => item.id === id) || null;
  }

  function demandById(id) {
    return demands.value.find((item) => item.id === id) || null;
  }

  function bookedCount(expertId, date) {
    return appointments.value.filter(
      (item) =>
        item.doctorId === expertId &&
        item.date === date &&
        !item.manualSlot &&
        ACTIVE_APPOINTMENT_STATUS.has(item.status)
    ).length;
  }

  function cancelDaysFor(appointment) {
    if (!appointment) return 0;
    const catalog = useCatalogStore();
    const expert = catalog.expertById(appointment.doctorId);
    return appointmentCancelDays(appointment, expert);
  }

  function canCancel(appointment) {
    if (!appointment || !["pending", "planning", "review", "revision", "confirmed"].includes(appointment.status)) {
      return { ok: false, message: "当前预约状态不可取消。" };
    }
    const rule = cancelDaysFor(appointment);
    const days = daysBetween(startOfDay(), appointment.date);
    if (days < rule) {
      return {
        ok: false,
        message: `${tierMeta(appointment.tier).short}医生需至少提前 ${rule} 天取消，当前距活动 ${
          days >= 0 ? days : 0
        } 天。`
      };
    }
    return { ok: true };
  }

  function validateAppointmentDraft(draft) {
    const required = [
      ["serviceType", "请选择服务类型"],
      ["hospitalId", "请选择履约医院"],
      ["doctorId", "请选择专家"],
      ["date", "请选择可预约日期"],
      ["activityTheme", "请填写活动主题"],
      ["participants", "请填写参与人群"],
      ["estimatedPeople", "请填写预计人数"],
      ["province", "请选择活动所在省市"],
      ["city", "请选择活动所在省市"],
      ["address", "请填写详细活动地址"]
    ];
    for (const [key, message] of required) {
      if (!String(draft[key] || "").trim()) return message;
    }
    if (Number(draft.estimatedPeople) <= 0) return "预计人数需大于 0。";
    return "";
  }

  function createAppointment(draft) {
    const session = useSessionStore();
    const catalog = useCatalogStore();
    if (!session.currentUser) return { ok: false, message: "请先登录。" };
    if (!session.currentUser.profileCompleted) {
      return { ok: false, message: "请先完善企业资料。" };
    }
    const error = validateAppointmentDraft(draft);
    if (error) return { ok: false, message: error };
    const expert = catalog.expertById(draft.doctorId);
    if (!expert || expert.published === false) {
      return { ok: false, message: "该专家当前不可预约，请重新选择。" };
    }
    if (!supportsService(expert, draft.serviceType)) {
      return { ok: false, message: "该专家不提供所选服务，请重新选择。" };
    }
    if (!expert.services.includes(draft.serviceType)) {
      return { ok: false, message: "专家服务类型不匹配。" };
    }
    if (catalog.remainingForDate(expert.id, draft.date) <= 0) {
      return { ok: false, message: "所选日期号源已约满，请重新选择。" };
    }
    if (isApiMode()) {
      return remoteBooking.createAppointment(draft).then((result) => {
        if (!result.ok) return result;
        const created = upsertAppointment(result.data?.appointment);
        if (!created) return hydrateApi().then(() => ({ ok: true }));
        return { ok: true, appointment: created };
      });
    }
    const hospital = catalog.hospitalById(draft.hospitalId);
    const now = new Date().toISOString();
    const appointment = {
      id: uid("BD"),
      code: `PKU-${new Date().getFullYear()}-${String(
        appointments.value.length + 1
      ).padStart(4, "0")}`,
      userId: session.currentUser.phone,
      orgName: session.currentUser.orgName,
      contactName: session.currentUser.name,
      contactPhone: session.currentUser.contactPhone,
      email: session.currentUser.email,
      serviceType: draft.serviceType,
      hospitalId: draft.hospitalId,
      hospitalName: hospital?.name || "",
      doctorId: expert.id,
      doctorName: expert.name,
      doctorTier: expert.tier,
      tier: expert.tier,
      leadDays: expert.leadDays,
      cancelDays: expertCancelDays(expert),
      date: draft.date,
      activityTheme: String(draft.activityTheme || "").trim(),
      participants: String(draft.participants || "").trim(),
      estimatedPeople: Number(draft.estimatedPeople),
      province: draft.province,
      city: draft.city,
      venueName: String(draft.venueName || "").trim(),
      address: String(draft.address || "").trim(),
      topicId: draft.topicId || "",
      topicTitle: draft.topicTitle || "",
      themeMonth: draft.themeMonth || null,
      status: "pending",
      projectOwner: null,
      plan: null,
      clientNote: draft.clientNote || "",
      adminNote: "",
      internalNote: "",
      source: "client",
      manualSlot: false,
      createdAt: now,
      updatedAt: now,
      history: [
        {
          at: now,
          actor: session.currentUser.name,
          action: "提交预约",
          detail: "机构已提交活动需求，等待医院运营接单。"
        }
      ]
    };
    appointments.value = [appointment, ...appointments.value];
    persist();
    logOperation("提交预约", `${appointment.hospitalName} · ${appointment.doctorName}`, {
      entityType: "appointment",
      entityId: appointment.id,
      hospitalId: appointment.hospitalId
    });
    return { ok: true, appointment };
  }

  function canOperatorAccess(appointment) {
    const session = useSessionStore();
    if (!session.currentAdmin) return false;
    if (session.hasGlobalAdminScope) return true;
    return session.adminHospitalId === appointment.hospitalId;
  }

  function acceptAppointment(id) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能接单。"
      };
    }
    const appointment = appointmentById(id);
    if (!appointment) return { ok: false, message: "预约不存在。" };
    if (!canOperatorAccess(appointment)) {
      return { ok: false, message: "无权处理该医院预约。" };
    }
    if (appointment.status !== "pending") {
      return { ok: false, message: "该预约已被接单。" };
    }
    if (isApiMode()) return remoteAppointmentAction(id, "accept", {});
    const owner = {
      username: session.currentAdmin.username,
      name: session.currentAdmin.name,
      phone: session.currentAdmin.phone
    };
    appointments.value = appointments.value.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "planning",
            projectOwner: owner,
            acceptedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            history: [
              {
                at: new Date().toISOString(),
                actor: owner.name,
                action: "接单",
                detail: `${owner.name} 已接单，成为本项目对接人。`
              },
              ...item.history
            ]
          }
        : item
    );
    persist();
    notify(
      appointment.userId,
      `${appointment.hospitalName} 已接单，项目对接人：${owner.name} ${owner.phone}`,
      id
    );
    logOperation("接单", `${appointment.hospitalName} · ${appointment.code}`, {
      entityType: "appointment",
      entityId: id,
      hospitalId: appointment.hospitalId
    });
    return { ok: true };
  }

  function savePlan(id, plan, options = {}) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能编辑活动方案。"
      };
    }
    const appointment = appointmentById(id);
    if (!appointment) return { ok: false, message: "预约不存在。" };
    if (!canOperatorAccess(appointment)) {
      return { ok: false, message: "无权处理该医院预约。" };
    }
    if (!["planning", "review", "revision", "confirmed"].includes(appointment.status)) {
      return { ok: false, message: "当前状态不可编辑方案。" };
    }
    if (isApiMode()) {
      return remoteAppointmentAction(id, "plan", {
        ...plan,
        attachments: plan.attachments || [],
        draft: Boolean(options.draft)
      });
    }
    const now = new Date().toISOString();
    const nextStatus = options.draft ? appointment.status : "review";
    appointments.value = appointments.value.map((item) =>
      item.id === id
        ? {
            ...item,
            plan: {
              ...(item.plan || {}),
              ...plan,
              attachments: plan.attachments || [],
              updatedAt: now
            },
            status: nextStatus,
            planUpdatedAt: now,
            updatedAt: now,
            history: [
              {
                at: now,
                actor: session.currentAdmin?.name || "院方",
                action: options.draft ? "保存方案草稿" : "提交方案",
                detail: options.draft
                  ? "院方已保存当前方案草稿。"
                  : "院方已完善方案并发起机构确认。"
              },
              ...item.history
            ]
          }
        : item
    );
    persist();
    if (!options.draft) {
      notify(
        appointment.userId,
        `${appointment.hospitalName} 已更新活动方案，请查看并确认。`,
        id
      );
    }
    logOperation(options.draft ? "保存方案" : "提交方案", appointment.code, {
      entityType: "appointment",
      entityId: id,
      hospitalId: appointment.hospitalId
    });
    return { ok: true };
  }

  function confirmPlan(id) {
    const session = useSessionStore();
    const appointment = appointmentById(id);
    if (!appointment || appointment.userId !== session.currentUser?.phone) {
      return { ok: false, message: "无权操作该预约。" };
    }
    if (appointment.status !== "review") {
      return { ok: false, message: "当前方案无需确认。" };
    }
    if (isApiMode()) return remoteAppointmentAction(id, "confirm", {});
    const now = new Date().toISOString();
    appointments.value = appointments.value.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "confirmed",
            confirmedAt: now,
            updatedAt: now,
            history: [
              {
                at: now,
                actor: session.currentUser.name,
                action: "确认方案",
                detail: "机构已确认最终活动方案。"
              },
              ...item.history
            ]
          }
        : item
    );
    persist();
    logOperation("确认方案", appointment.code, {
      entityType: "appointment",
      entityId: id,
      hospitalId: appointment.hospitalId
    });
    return { ok: true };
  }

  function requestRevision(id, note) {
    const session = useSessionStore();
    const appointment = appointmentById(id);
    if (!appointment || appointment.userId !== session.currentUser?.phone) {
      return { ok: false, message: "无权操作该预约。" };
    }
    if (!["review", "confirmed"].includes(appointment.status)) {
      return { ok: false, message: "当前状态不可申请修改。" };
    }
    if (!String(note || "").trim()) {
      return { ok: false, message: "请填写修改内容。" };
    }
    if (isApiMode()) {
      return remoteAppointmentAction(id, "revision", { feedback: String(note).trim() });
    }
    const now = new Date().toISOString();
    appointments.value = appointments.value.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "revision",
            clientNote: String(note).trim(),
            revisionRequestedAt: now,
            updatedAt: now,
            history: [
              {
                at: now,
                actor: session.currentUser.name,
                action: "申请修改",
                detail: String(note).trim()
              },
              ...item.history
            ]
          }
        : item
    );
    persist();
    notify(
      appointment.userId,
      `已提交修改申请，${appointment.hospitalName} 将更新方案。`,
      id
    );
    return { ok: true };
  }

  function updateAppointmentAddress(id, addressDraft) {
    const session = useSessionStore();
    const appointment = appointmentById(id);
    if (!appointment || appointment.userId !== session.currentUser?.phone) {
      return { ok: false, message: "无权操作该预约。" };
    }
    if (!String(addressDraft.address || "").trim()) {
      return { ok: false, message: "请填写详细活动地址。" };
    }
    if (isApiMode()) return remoteAppointmentAction(id, "location", addressDraft);
    const now = new Date().toISOString();
    const wasConfirmed = appointment.status === "confirmed";
    appointments.value = appointments.value.map((item) =>
      item.id === id
        ? {
            ...item,
            province: addressDraft.province || item.province,
            city: addressDraft.city || item.city,
            venueName: String(
              addressDraft.venueName ?? item.venueName ?? ""
            ).trim(),
            address: addressDraft.address,
            status: wasConfirmed ? "revision" : item.status,
            plan: item.plan
              ? {
                  ...item.plan,
                  address: addressDraft.address,
                  updatedAt: now
                }
              : item.plan,
            updatedAt: now,
            history: [
              {
                at: now,
                actor: session.currentUser.name,
                action: "更新活动地址",
                detail: `${addressDraft.province || item.province}${
                  addressDraft.city || item.city
                } ${addressDraft.address}${wasConfirmed ? "，方案需院方重新确认" : ""}`
              },
              ...item.history
            ]
          }
        : item
    );
    persist();
    return {
      ok: true,
      message: wasConfirmed
        ? "地址已更新，院方需重新确认方案。"
        : "地址已更新。"
    };
  }

  function cancelAppointment(id, reason) {
    const session = useSessionStore();
    const appointment = appointmentById(id);
    if (!appointment || appointment.userId !== session.currentUser?.phone) {
      return { ok: false, message: "无权操作该预约。" };
    }
    const check = canCancel(appointment);
    if (!check.ok) return check;
    if (!String(reason || "").trim()) {
      return { ok: false, message: "请填写取消原因。" };
    }
    if (isApiMode()) {
      return remoteAppointmentAction(id, "cancel", {
        reason: String(reason).trim()
      });
    }
    const now = new Date().toISOString();
    appointments.value = appointments.value.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "cancelled",
            cancelReason: String(reason).trim(),
            cancelledAt: now,
            updatedAt: now,
            history: [
              {
                at: now,
                actor: session.currentUser.name,
                action: "取消预约",
                detail: String(reason).trim()
              },
              ...item.history
            ]
          }
        : item
    );
    persist();
    logOperation("取消预约", appointment.code, {
      entityType: "appointment",
      entityId: id,
      hospitalId: appointment.hospitalId
    });
    return { ok: true };
  }

  function completeAppointment(id) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能修改项目状态。"
      };
    }
    const appointment = appointmentById(id);
    if (!appointment || !canOperatorAccess(appointment)) {
      return { ok: false, message: "无权操作该预约。" };
    }
    if (appointment.status !== "confirmed") {
      return { ok: false, message: "仅已确认预约可标记完成。" };
    }
    if (isApiMode()) return remoteAppointmentAction(id, "complete", {});
    const now = new Date().toISOString();
    appointments.value = appointments.value.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "completed",
            completedAt: now,
            updatedAt: now,
            history: [
              {
                at: now,
                actor: session.currentAdmin.name,
                action: "标记完成",
                detail: "院方已标记活动完成。"
              },
              ...item.history
            ]
          }
        : item
    );
    persist();
    logOperation("标记完成", appointment.code, {
      entityType: "appointment",
      entityId: id,
      hospitalId: appointment.hospitalId
    });
    return { ok: true };
  }

  function saveInternalNote(id, note) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能编辑内部备注。"
      };
    }
    const appointment = appointmentById(id);
    if (!appointment || !canOperatorAccess(appointment)) {
      return { ok: false, message: "无权操作该预约。" };
    }
    if (isApiMode()) {
      return remoteAppointmentAction(id, "internalNote", {
        note: String(note || "")
      });
    }
    appointments.value = appointments.value.map((item) =>
      item.id === id
        ? {
            ...item,
            internalNote: String(note || ""),
            updatedAt: new Date().toISOString()
          }
        : item
    );
    persist();
    logOperation("更新内部备注", appointment.code, {
      entityType: "appointment",
      entityId: id,
      hospitalId: appointment.hospitalId
    });
    return { ok: true };
  }

  function createDemand(draft) {
    const session = useSessionStore();
    const catalog = useCatalogStore();
    if (!session.currentUser) return { ok: false, message: "请先登录。" };
    const targetHospital = catalog.activeHospitals.find(
      (hospital) => hospital.id === String(draft.targetHospitalId || "")
    );
    if (!targetHospital) {
      return { ok: false, message: "请选择目标医院。" };
    }
    if (!String(draft.serviceType || "").trim()) {
      return { ok: false, message: "请选择服务类型。" };
    }
    if (!String(draft.city || "").trim()) {
      return { ok: false, message: "请选择所在城市。" };
    }
    if (!String(draft.participants || "").trim()) {
      return { ok: false, message: "请填写参与人群。" };
    }
    if (Number(draft.estimatedPeople) <= 0) {
      return { ok: false, message: "请填写预计人数。" };
    }
    if (!String(draft.topic || "").trim()) {
      return { ok: false, message: "请填写需求主题。" };
    }
    const normalizedDraft = {
      ...draft,
      targetType: "hospital",
      targetHospitalId: targetHospital.id,
      targetHospitalName: targetHospital.name
    };
    if (isApiMode()) {
      return remoteBooking.createDemand(normalizedDraft).then((result) => {
        if (!result.ok) return result;
        const created = upsertDemand(result.data?.demand);
        if (!created) return hydrateApi().then(() => ({ ok: true }));
        return { ok: true, demand: created };
      });
    }
    const now = new Date().toISOString();
    const demand = {
      id: uid("RQ"),
      code: `REQ-${new Date().getFullYear()}-${String(
        demands.value.length + 1
      ).padStart(4, "0")}`,
      userId: session.currentUser.phone,
      orgName: session.currentUser.orgName,
      contactName: session.currentUser.name,
      contactPhone: session.currentUser.contactPhone,
      email: session.currentUser.email,
      targetType: normalizedDraft.targetType,
      targetHospitalId: normalizedDraft.targetHospitalId,
      targetHospitalName: normalizedDraft.targetHospitalName,
      serviceType: draft.serviceType,
      province: draft.province,
      city: draft.city,
      preferredMonth: Number(draft.preferredMonth) || null,
      preferredDate: draft.preferredDate || "",
      participants: String(draft.participants).trim(),
      estimatedPeople: Number(draft.estimatedPeople),
      topic: String(draft.topic).trim(),
      note: String(draft.note || "").trim(),
      status: "pending",
      matched: null,
      convertedAppointmentId: "",
      contactNote: "",
      createdAt: now,
      updatedAt: now
    };
    demands.value = [demand, ...demands.value];
    persist();
    logOperation("提交提需", `${demand.targetHospitalName} · ${demand.topic}`, {
      entityType: "demand",
      entityId: demand.id,
      hospitalId: demand.targetHospitalId
    });
    return { ok: true, demand };
  }

  function canAdminAccessDemand(demand) {
    const session = useSessionStore();
    if (!session.currentAdmin) return false;
    if (session.hasGlobalAdminScope) return true;
    if (demand.targetType === "group") return false;
    return demand.targetHospitalId === session.adminHospitalId;
  }

  function contactDemand(id, note) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能更新需求状态。"
      };
    }
    const demand = demandById(id);
    if (!demand || !canAdminAccessDemand(demand)) {
      return { ok: false, message: "无权处理该需求。" };
    }
    if (demand.status !== "pending") {
      return { ok: false, message: "仅待联系需求可标记已联系。" };
    }
    if (isApiMode()) {
      return remoteDemandAction(id, "contact", { note: String(note || "") });
    }
    demands.value = demands.value.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "contacted",
            contactNote: String(note || item.contactNote || ""),
            contactedAt: new Date().toISOString(),
            operator: {
              username: session.currentAdmin.username,
              name: session.currentAdmin.name,
              phone: session.currentAdmin.phone
            },
            updatedAt: new Date().toISOString()
          }
        : item
    );
    persist();
    notify(demand.userId, "您的提需已由院方联系，请保持电话畅通。", id);
    logOperation("提需联系", demand.code, {
      entityType: "demand",
      entityId: id,
      hospitalId: demand.targetHospitalId
    });
    return { ok: true };
  }

  function matchDemand(id, match) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能匹配资源。"
      };
    }
    const demand = demandById(id);
    if (!demand || !canAdminAccessDemand(demand)) {
      return { ok: false, message: "无权处理该需求。" };
    }
    if (demand.status === "pending") {
      return { ok: false, message: "请先标记已联系，再匹配资源。" };
    }
    if (!["contacted", "matched"].includes(demand.status)) {
      return { ok: false, message: "当前需求状态不可匹配。" };
    }
    if (!match.doctorId || !match.date) {
      return { ok: false, message: "请选择专家与协调日期。" };
    }
    if (isApiMode()) return remoteDemandAction(id, "match", match);
    demands.value = demands.value.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "matched",
            matched: {
              hospitalId: match.hospitalId || item.targetHospitalId,
              hospitalName: match.hospitalName || item.targetHospitalName,
              doctorId: match.doctorId,
              doctorName: match.doctorName,
              tier: match.tier,
              date: match.date,
              note: match.note || ""
            },
            matchedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        : item
    );
    persist();
    notify(demand.userId, "院方已为您匹配专家与日期，请查看并生成预约。", id);
    logOperation("提需匹配", demand.code, {
      entityType: "demand",
      entityId: id,
      hospitalId: demand.targetHospitalId
    });
    return { ok: true };
  }

  function convertDemandToAppointment(id, draft = {}) {
    const session = useSessionStore();
    const catalog = useCatalogStore();
    const demand = demandById(id);
    if (!demand || demand.userId !== session.currentUser?.phone) {
      return { ok: false, message: "无权操作该需求。" };
    }
    if (demand.status !== "matched" || !demand.matched) {
      return { ok: false, message: "需求尚未完成资源匹配。" };
    }
    if (demand.convertedAppointmentId) {
      return {
        ok: false,
        message: "该需求已生成预约，请前往我的预约查看。"
      };
    }
    if (isApiMode()) {
      if (!String(draft.address || "").trim()) {
        return { ok: false, message: "请填写详细活动地址。" };
      }
      return remoteBooking.convertDemand(id, draft).then(async (result) => {
        if (!result.ok) return result;
        const created = upsertAppointment(result.data?.appointment);
        await hydrateApi();
        return created
          ? { ok: true, appointment: created }
          : { ok: true, appointment: result.data?.appointment || null };
      });
    }
    const expert = catalog.expertById(demand.matched.doctorId);
    const hospital = catalog.hospitalById(demand.matched.hospitalId);
    const now = new Date().toISOString();
    const appointment = {
      id: uid("BD"),
      code: `PKU-${new Date().getFullYear()}-${String(
        appointments.value.length + 1
      ).padStart(4, "0")}`,
      userId: session.currentUser.phone,
      orgName: session.currentUser.orgName,
      contactName: session.currentUser.name,
      contactPhone: session.currentUser.contactPhone,
      email: session.currentUser.email,
      serviceType: demand.serviceType,
      hospitalId: demand.matched.hospitalId,
      hospitalName: hospital?.name || demand.matched.hospitalName,
      doctorId: demand.matched.doctorId,
      doctorName: demand.matched.doctorName,
      doctorTier: expert?.tier || demand.matched.tier,
      tier: expert?.tier || demand.matched.tier,
      leadDays: expert?.leadDays || 0,
      cancelDays: expertCancelDays(expert || {
        tier: demand.matched.tier
      }),
      date: demand.matched.date,
      activityTheme: draft.activityTheme || demand.topic,
      participants: draft.participants || demand.participants,
      estimatedPeople: Number(draft.estimatedPeople || demand.estimatedPeople),
      province: draft.province || demand.province,
      city: draft.city || demand.city,
      venueName: String(draft.venueName || "").trim(),
      address: String(draft.address || "").trim(),
      topicId: "",
      topicTitle:
        demand.serviceType === "讲座" ? demand.topic : "",
      themeMonth: null,
      status: "pending",
      /**
       * 提需匹配只代表院方已协调好资源，正式预约仍需医院运营接单。
       * 接单前不能提前展示项目对接人。
       */
      projectOwner: null,
      plan: null,
      clientNote: demand.note || "",
      adminNote: "",
      internalNote: "",
      source: "demand",
      demandId: demand.id,
      manualSlot: true,
      createdAt: now,
      updatedAt: now,
      history: [
        {
          at: now,
          actor: session.currentUser.name,
          action: "基于提需生成预约",
          detail: "医院已完成资源匹配，机构确认生成预约，无需重新占用公开号源。"
        }
      ]
    };
    if (!appointment.address) {
      return { ok: false, message: "请填写详细活动地址。" };
    }
    appointments.value = [appointment, ...appointments.value];
    demands.value = demands.value.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "converted",
            convertedAppointmentId: appointment.id,
            updatedAt: now
          }
        : item
    );
    persist();
    notify(
      demand.userId,
      "提需已生成正式预约，等待医院运营接单并完善方案。",
      appointment.id
    );
    logOperation("提需生成预约", demand.code, {
      entityType: "demand",
      entityId: id,
      hospitalId: appointment.hospitalId
    });
    return { ok: true, appointment };
  }

  function closeDemand(id, note) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能关闭需求。"
      };
    }
    const demand = demandById(id);
    if (!demand || !canAdminAccessDemand(demand)) {
      return { ok: false, message: "无权处理该需求。" };
    }
    if (demand.status === "cancelled") {
      return { ok: false, message: "已取消的提需单不能继续处理。" };
    }
    if (isApiMode()) {
      return remoteDemandAction(id, "close", { reason: String(note || "") });
    }
    demands.value = demands.value.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "closed",
            contactNote: String(note || item.contactNote || ""),
            updatedAt: new Date().toISOString()
          }
        : item
    );
    persist();
    logOperation("关闭需求", demand.code, {
      entityType: "demand",
      entityId: id,
      hospitalId: demand.targetHospitalId
    });
    return { ok: true };
  }

  function cancelClientDemand(id, reason = "") {
    const session = useSessionStore();
    if (!session.currentUser) {
      return { ok: false, message: "请先登录。" };
    }
    const demand = demandById(id);
    if (!demand || demand.userId !== session.currentUser.phone) {
      return { ok: false, message: "无权取消该提需。" };
    }
    if (demand.status === "cancelled") {
      return { ok: true, demand, message: "该提需已取消。" };
    }
    if (demand.status === "closed") {
      return { ok: false, message: "已关闭的提需单不能取消。" };
    }
    if (isApiMode()) {
      return remoteDemandAction(id, "cancel", { reason: String(reason || "") });
    }
    const now = new Date().toISOString();
    demands.value = demands.value.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "cancelled",
            cancelReason: String(reason || ""),
            cancelledAt: now,
            cancelledBy: {
              role: "client",
              phone: session.currentUser.phone,
              name: session.currentUser.name
            },
            updatedAt: now
          }
        : item
    );
    persist();
    logOperation("机构取消提需", demand.code, {
      entityType: "demand",
      entityId: id,
      hospitalId: demand.targetHospitalId
    });
    return { ok: true, demand: demandById(id) };
  }

  function adminAppointments(options = {}) {
    const session = useSessionStore();
    if (!session.currentAdmin) return [];
    const { status = "all", onlyMine = false } = options;
    return appointments.value.filter((appointment) => {
      if (!canOperatorAccess(appointment)) return false;
      if (onlyMine && appointment.projectOwner?.username !== session.currentAdmin.username) {
        return false;
      }
      if (status !== "all" && appointment.status !== status) return false;
      return true;
    });
  }

  function adminDemands(options = {}) {
    const session = useSessionStore();
    if (!session.currentAdmin) return [];
    const { status = "all" } = options;
    return demands.value.filter((demand) => {
      if (!canAdminAccessDemand(demand)) return false;
      if (status !== "all" && demand.status !== status) return false;
      return true;
    });
  }

  function buildPushMessage(appointment, channel = "sms") {
    const user = useSessionStore().users.find(
      (item) => item.phone === appointment.userId
    );
    const contact = appointment.contactName || user?.name || "您好";
    const org = appointment.orgName || user?.orgName || "贵单位";
    const date = appointment.date || "待确认";
    if (channel === "email") {
      return {
        to: appointment.email || user?.email || "",
        subject: `【北大医疗名医入企】${org} · ${appointment.activityTheme} 方案确认`,
        body: `${contact}老师，您好：\n\n${org} 的「${appointment.activityTheme}」活动方案已更新。\n\n履约医院：${appointment.hospitalName}\n专家：${appointment.doctorName}\n活动日期：${date}\n项目负责人：${appointment.projectOwner?.name || "待接单"}\n联系电话：${appointment.projectOwner?.phone || "待接单"}\n\n请登录名医入企平台查看方案详情并确认。\n\n北京大学国际医院 · 名医入企项目组`
      };
    }
    return `【北大医疗名医入企】${contact}老师您好，${org}「${appointment.activityTheme}」活动方案已更新：${date}，履约医院${appointment.hospitalName}，专家${appointment.doctorName}。项目负责人${appointment.projectOwner?.name || "待接单"} ${appointment.projectOwner?.phone || ""}。请登录平台查看确认。`;
  }

  function markPushCopied(appointmentId, channel = "sms") {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能记录推送。"
      };
    }
    const appointment = appointmentById(appointmentId);
    if (!appointment) return { ok: false, message: "预约不存在。" };
    const message = buildPushMessage(appointment, channel);
    pushCopies.value = [
      {
        id: uid("PUSH"),
        appointmentId,
        channel,
        content: channel === "email" ? message.body : message,
        recipient: channel === "email" ? message.to : appointment.contactPhone,
        planUpdatedAt: appointment.plan?.updatedAt || "",
        createdAt: new Date().toISOString(),
        actor: useSessionStore().currentAdmin?.name || ""
      },
      ...pushCopies.value
    ].filter(
      (item, index, list) =>
        list.findIndex(
          (candidate) =>
            candidate.appointmentId === appointmentId &&
            candidate.channel === channel
        ) === index
    );
    persist();
    logOperation(
      channel === "email" ? "复制邮件" : "复制推送",
      `${appointment.code} · ${appointment.contactName}`,
      {
        entityType: "appointment",
        entityId: appointmentId,
        hospitalId: appointment.hospitalId
      }
    );
    if (isApiMode()) {
      remoteBooking
        .markPushCopied({
          appointmentId,
          channel,
          recipient:
            channel === "email" ? message.to : appointment.contactPhone,
          contentSnapshot: channel === "email" ? message.body : message,
          planUpdatedAt: appointment.plan?.updatedAt || ""
        })
        .then((result) => {
          if (!result.ok) {
            useUiStore().error(
              `推送记录同步失败：${result.message}（本地已标记）`
            );
          }
        });
    }
    return { ok: true };
  }

  function hasCopied(appointmentId, channel = "sms") {
    const appointment = appointmentById(appointmentId);
    const record = pushCopies.value.find(
      (item) =>
        item.appointmentId === appointmentId && item.channel === channel
    );
    if (!record) return false;
    return (
      !appointment?.plan?.updatedAt ||
      record.planUpdatedAt === appointment.plan.updatedAt
    );
  }

  function savePlanTemplate(draft) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能维护方案模版。"
      };
    }
    const existing = planTemplates.value.find((item) => item.id === draft.id);
    const next = {
      ...existing,
      ...draft,
      id: existing?.id || uid("TPL"),
      fields: { ...(draft.fields || {}) },
      updatedAt: new Date().toISOString(),
      createdAt: existing?.createdAt || new Date().toISOString()
    };
    applyPlanTemplate(next);
    if (isApiMode()) {
      return remoteBooking.saveTemplate(draft).then((result) => {
        if (!result.ok) return result;
        const saved = { ...next, ...(result.data.template || {}) };
        applyPlanTemplate(saved);
        return { ok: true, template: saved };
      });
    }
    persist();
    logOperation("保存方案模版", next.name, {
      entityType: "template",
      entityId: next.id
    });
    return { ok: true, template: next };
  }

  function applyPlanTemplate(next) {
    const existing = planTemplates.value.find((item) => item.id === next.id);
    if (existing) {
      planTemplates.value = planTemplates.value.map((item) =>
        item.id === existing.id ? next : item
      );
    } else {
      planTemplates.value = [next, ...planTemplates.value];
    }
  }

  function removePlanTemplate(id) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能删除方案模版。"
      };
    }
    const target = planTemplates.value.find((item) => item.id === id);
    planTemplates.value = planTemplates.value.filter((item) => item.id !== id);
    if (isApiMode()) {
      return remoteBooking
        .removeTemplate(id)
        .then((result) => (result.ok ? { ok: true } : result));
    }
    persist();
    logOperation("删除方案模版", target?.name || id, {
      entityType: "template",
      entityId: id
    });
    return { ok: true };
  }

  function savePoster(draft) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能维护海报。"
      };
    }
    if (dataUrlByteSize(draft.image) > POSTER_IMAGE_MAX_BYTES) {
      return {
        ok: false,
        message: "海报图片超过 2MB，请重新上传。"
      };
    }
    const existing = posters.value.find((item) => item.id === draft.id);
    const next = {
      ...existing,
      ...draft,
      id: existing?.id || uid("POSTER"),
      active: draft.active !== false,
      updatedAt: new Date().toISOString()
    };
    applyPoster(next);
    if (isApiMode()) {
      return remoteBooking.savePoster(draft).then((result) => {
        if (!result.ok) return result;
        const saved = { ...next, ...(result.data.poster || {}) };
        applyPoster(saved);
        return { ok: true, poster: saved };
      });
    }
    persist();
    logOperation("保存展业海报", next.title, {
      entityType: "poster",
      entityId: next.id,
      hospitalId: next.hospitalId
    });
    return { ok: true, poster: next };
  }

  function applyPoster(next) {
    const existing = posters.value.find((item) => item.id === next.id);
    if (existing) {
      posters.value = posters.value.map((item) =>
        item.id === existing.id ? next : item
      );
    } else {
      posters.value = [next, ...posters.value];
    }
  }

  function removePoster(id) {
    const session = useSessionStore();
    if (session.currentAdmin && !session.canEditAdmin) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能删除海报。"
      };
    }
    const target = posters.value.find((item) => item.id === id);
    posters.value = posters.value.filter((item) => item.id !== id);
    if (isApiMode()) {
      return remoteBooking
        .removePoster(id)
        .then((result) => (result.ok ? { ok: true } : result));
    }
    persist();
    logOperation("删除展业海报", target?.title || id, {
      entityType: "poster",
      entityId: id
    });
    return { ok: true };
  }

  function availableTemplates(hospitalId) {
    return planTemplates.value.filter(
      (template) =>
        template.active !== false &&
        (!template.hospitalId || template.hospitalId === hospitalId)
    );
  }

  function validateAttachment(file) {
    if (!file) return "请选择文件。";
    if (file.size > ATTACHMENT_LIMIT_BYTES) {
      return "文件不能超过 20MB。";
    }
    if (
      !/\.(pdf|ppt|pptx)$/i.test(file.name) &&
      !["application/pdf", "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation"].includes(file.type)
    ) {
      return "仅支持 PDF、PPT、PPTX 文件。";
    }
    return "";
  }

  function unreadForClient() {
    const session = useSessionStore();
    return notifications.value.filter(
      (item) =>
        item.userId === session.currentUser?.phone &&
        item.read === false
    ).length;
  }

  function markNotificationsRead() {
    const session = useSessionStore();
    notifications.value = notifications.value.map((item) =>
      item.userId === session.currentUser?.phone
        ? { ...item, read: true }
        : item
    );
    persist();
  }

  return {
    appointments,
    demands,
    planTemplates,
    pushCopies,
    posters,
    operationLogs,
    notifications,
    clientAppointments,
    clientDemands,
    appointmentById,
    demandById,
    bookedCount,
    cancelDaysFor,
    canCancel,
    validateAppointmentDraft,
    createAppointment,
    canOperatorAccess,
    acceptAppointment,
    savePlan,
    confirmPlan,
    requestRevision,
    updateAppointmentAddress,
    cancelAppointment,
    completeAppointment,
    saveInternalNote,
    createDemand,
    canAdminAccessDemand,
    contactDemand,
    matchDemand,
    convertDemandToAppointment,
    closeDemand,
    cancelClientDemand,
    adminAppointments,
    adminDemands,
    buildPushMessage,
    markPushCopied,
    hasCopied,
    savePlanTemplate,
    removePlanTemplate,
    savePoster,
    removePoster,
    availableTemplates,
    validateAttachment,
    unreadForClient,
    markNotificationsRead,
    hydrateApi,
    logOperation,
    persist
  };
});
