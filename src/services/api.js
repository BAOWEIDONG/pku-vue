import { isApiMode } from "@/config/runtime";
import {
  ApiError,
  buildPath,
  buildQuery,
  http,
  onUnauthorized,
  request,
  setAccessToken
} from "./http";
import { ENDPOINTS } from "./endpoints";

export { ApiError, onUnauthorized, setAccessToken };

function requireApi() {
  if (!isApiMode()) {
    throw new ApiError("当前为 demo 模式，请设置 VITE_API_MODE=api。", {
      code: "API_MODE_DISABLED"
    });
  }
}

function idempotencyKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `idem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export const authApi = Object.freeze({
  csrf() {
    requireApi();
    return request(ENDPOINTS.auth.csrf, { method: "GET", skipCsrf: true });
  },
  sendInstitutionCode(phone) {
    requireApi();
    return http.post(ENDPOINTS.auth.sendCode, { phone });
  },
  async loginInstitution(payload) {
    requireApi();
    const result = await http.post(ENDPOINTS.auth.loginClient, payload);
    if (result?.token) setAccessToken(result.token);
    return result;
  },
  async loginAdmin(payload) {
    requireApi();
    const result = await http.post(ENDPOINTS.auth.loginAdmin, payload);
    if (result?.token) setAccessToken(result.token);
    return result;
  },
  session() {
    requireApi();
    return http.get(ENDPOINTS.auth.session, { skipUnauthorized: true });
  },
  async logout() {
    requireApi();
    try {
      return await http.post(ENDPOINTS.auth.logout);
    } finally {
      setAccessToken("");
    }
  },
  updateProfile(payload) {
    requireApi();
    return http.patch(ENDPOINTS.profile, payload);
  }
});

export const catalogApi = Object.freeze({
  bootstrap() {
    requireApi();
    return http.get(ENDPOINTS.bootstrap);
  },
  hospitals(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.hospitals.list}${buildQuery(params)}`);
  },
  experts(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.experts.list}${buildQuery(params)}`);
  },
  expert(id) {
    requireApi();
    return http.get(buildPath(ENDPOINTS.experts.detail, { id }));
  },
  themes(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.themes.list}${buildQuery(params)}`);
  },
  theme(id) {
    requireApi();
    return http.get(buildPath(ENDPOINTS.themes.detail, { id }));
  },
  slots(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.slots.list}${buildQuery(params)}`);
  },
  saveSlots(payload) {
    requireApi();
    return http.put(ENDPOINTS.slots.batch, payload);
  }
});

export const adminApi = Object.freeze({
  hospitals(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.hospitals.adminList}${buildQuery(params)}`);
  },
  createHospital(payload) {
    requireApi();
    return http.post(ENDPOINTS.hospitals.create, payload);
  },
  updateHospital(id, payload) {
    requireApi();
    return http.patch(buildPath(ENDPOINTS.hospitals.update, { id }), payload);
  },
  experts(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.experts.adminList}${buildQuery(params)}`);
  },
  createExpert(payload) {
    requireApi();
    return http.post(ENDPOINTS.experts.create, payload);
  },
  updateExpert(id, payload) {
    requireApi();
    return http.patch(buildPath(ENDPOINTS.experts.update, { id }), payload);
  },
  saveTheme(hospitalId, month, payload) {
    requireApi();
    return http.put(
      buildPath(ENDPOINTS.themes.upsert, { hospitalId, month }),
      payload
    );
  },
  institutions(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.accounts.institutions}${buildQuery(params)}`);
  },
  saveInstitution(draft) {
    requireApi();
    return draft.originalPhone
      ? http.patch(
          buildPath(ENDPOINTS.accounts.institution, {
            phone: draft.originalPhone
          }),
          draft
        )
      : http.post(ENDPOINTS.accounts.institutions, draft);
  },
  operators(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.accounts.operators}${buildQuery(params)}`);
  },
  saveOperator(draft) {
    requireApi();
    return draft.originalUsername
      ? http.patch(
          buildPath(ENDPOINTS.accounts.operator, {
            username: draft.originalUsername
          }),
          draft
        )
      : http.post(ENDPOINTS.accounts.operators, draft);
  }
});

export const appointmentApi = Object.freeze({
  list(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.appointments.list}${buildQuery(params)}`);
  },
  detail(id) {
    requireApi();
    return http.get(buildPath(ENDPOINTS.appointments.detail, { id }));
  },
  create(payload, options = {}) {
    requireApi();
    return http.post(ENDPOINTS.appointments.create, payload, {
      headers: {
        "Idempotency-Key": options.idempotencyKey || idempotencyKey()
      },
      signal: options.signal
    });
  },
  accept(id) {
    requireApi();
    return http.post(buildPath(ENDPOINTS.appointments.accept, { id }));
  },
  savePlan(id, payload) {
    requireApi();
    return http.put(buildPath(ENDPOINTS.appointments.plan, { id }), payload);
  },
  confirm(id) {
    requireApi();
    return http.post(buildPath(ENDPOINTS.appointments.confirm, { id }));
  },
  requestRevision(id, feedback) {
    requireApi();
    return http.post(buildPath(ENDPOINTS.appointments.revision, { id }), {
      feedback
    });
  },
  updateLocation(id, payload) {
    requireApi();
    return http.patch(buildPath(ENDPOINTS.appointments.location, { id }), payload);
  },
  cancel(id, reason) {
    requireApi();
    return http.post(buildPath(ENDPOINTS.appointments.cancel, { id }), {
      reason
    });
  },
  complete(id) {
    requireApi();
    return http.post(buildPath(ENDPOINTS.appointments.complete, { id }));
  },
  saveInternalNote(id, note) {
    requireApi();
    return http.patch(
      buildPath(ENDPOINTS.appointments.internalNote, { id }),
      { note }
    );
  }
});

export const demandApi = Object.freeze({
  list(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.demands.list}${buildQuery(params)}`);
  },
  detail(id) {
    requireApi();
    return http.get(buildPath(ENDPOINTS.demands.detail, { id }));
  },
  create(payload) {
    requireApi();
    return http.post(ENDPOINTS.demands.create, payload);
  },
  contact(id, payload = {}) {
    requireApi();
    return http.post(buildPath(ENDPOINTS.demands.contact, { id }), payload);
  },
  match(id, payload) {
    requireApi();
    return http.post(buildPath(ENDPOINTS.demands.match, { id }), payload);
  },
  cancel(id, reason) {
    requireApi();
    return http.post(buildPath(ENDPOINTS.demands.cancel, { id }), { reason });
  },
  close(id, reason) {
    requireApi();
    return http.post(buildPath(ENDPOINTS.demands.close, { id }), { reason });
  }
});

export const contentApi = Object.freeze({
  templates(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.templates.list}${buildQuery(params)}`);
  },
  saveTemplate(draft) {
    requireApi();
    return draft.id
      ? http.put(buildPath(ENDPOINTS.templates.update, { id: draft.id }), draft)
      : http.post(ENDPOINTS.templates.create, draft);
  },
  removeTemplate(id) {
    requireApi();
    return http.delete(buildPath(ENDPOINTS.templates.remove, { id }));
  },
  posters(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.posters.list}${buildQuery(params)}`);
  },
  savePoster(draft) {
    requireApi();
    return draft.id
      ? http.put(buildPath(ENDPOINTS.posters.update, { id: draft.id }), draft)
      : http.post(ENDPOINTS.posters.create, draft);
  },
  removePoster(id) {
    requireApi();
    return http.delete(buildPath(ENDPOINTS.posters.remove, { id }));
  },
  notifications(params = {}) {
    requireApi();
    return http.get(`${ENDPOINTS.notifications.list}${buildQuery(params)}`);
  },
  markNotificationSent(payload) {
    requireApi();
    return http.post(ENDPOINTS.notifications.markSent, payload);
  }
});

export const fileApi = Object.freeze({
  presign(payload) {
    requireApi();
    return http.post(ENDPOINTS.files.presign, payload);
  },
  signedUrl(id) {
    requireApi();
    return http.get(buildPath(ENDPOINTS.files.signedUrl, { id }));
  },
  async upload(file, meta = {}) {
    requireApi();
    const target = unwrapUploadTarget(
      await http.post(ENDPOINTS.files.presign, {
        fileName: file.name,
        contentType: file.type || "application/octet-stream",
        size: file.size,
        ...meta
      })
    );
    const response = await fetch(target.uploadUrl, {
      method: target.method || "PUT",
      headers: target.headers || {
        "Content-Type": file.type || "application/octet-stream"
      },
      body: file
    });
    if (!response.ok) {
      throw new ApiError(`附件上传失败（HTTP ${response.status}）`, {
        status: response.status,
        code: "UPLOAD_FAILED"
      });
    }
    return target;
  }
});

function unwrapUploadTarget(payload) {
  const data =
    payload && typeof payload === "object" && payload.data ? payload.data : payload;
  const uploadUrl = data?.uploadUrl || data?.url || "";
  if (!uploadUrl) {
    throw new ApiError("附件上传地址缺失，请检查后端 /files/presign 返回值。", {
      code: "UPLOAD_TARGET_MISSING"
    });
  }
  return {
    fileId: data.fileId || data.id || "",
    uploadUrl,
    method: data.method || "PUT",
    headers: data.headers || null,
    publicUrl: data.publicUrl || data.downloadUrl || data.url || ""
  };
}
