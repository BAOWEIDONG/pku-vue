import { computed, ref } from "vue";
import { defineStore } from "pinia";
import {
  DEMO_CODE,
  STORAGE_KEYS
} from "@/constants";
import { readStorage, removeStorage, writeStorage } from "@/repositories/storage";
import { uid } from "@/utils/date";
import { isApiMode } from "@/config/runtime";
import { remoteAuth } from "@/repositories/remote";
import { adminApi } from "@/services/api";
import { camelize, listOf } from "@/services/mappers";

function normalizeAdminRole(value) {
  return ["superadmin", "viewer", "operator"].includes(value)
    ? value
    : "operator";
}

function sessionTime(value) {
  const time = Date.parse(String(value?.at || ""));
  return Number.isFinite(time) ? time : 0;
}

function inferLastPortal(clientSession, adminSession) {
  const hasClient = Boolean(clientSession?.phone);
  const hasAdmin = Boolean(adminSession?.username);
  if (hasAdmin && !hasClient) return "admin";
  if (hasClient && !hasAdmin) return "client";
  if (!hasClient && !hasAdmin) return "";
  return sessionTime(adminSession) >= sessionTime(clientSession)
    ? "admin"
    : "client";
}

export const useSessionStore = defineStore("session", () => {
  const users = ref(readStorage(STORAGE_KEYS.users, []));
  const institutionAccounts = ref(
    readStorage(STORAGE_KEYS.institutionAccounts, [])
  );
  const session = ref(readStorage(STORAGE_KEYS.session, null));
  const adminAccounts = ref(readStorage(STORAGE_KEYS.adminAccounts, []));
  const adminSession = ref(readStorage(STORAGE_KEYS.adminSession, null));
  const storedPortal = readStorage(STORAGE_KEYS.lastPortal, "");
  const lastPortal = ref(
    ["client", "admin"].includes(storedPortal)
      ? storedPortal
      : inferLastPortal(session.value, adminSession.value)
  );
  const lastError = ref("");

  const currentUser = computed(() => {
    if (!session.value?.phone) return null;
    return (
      users.value.find((user) => user.phone === session.value.phone) || null
    );
  });
  const isClientLoggedIn = computed(() => Boolean(currentUser.value));
  const currentAdmin = computed(() => {
    if (!adminSession.value?.username) return null;
    return (
      adminAccounts.value.find(
        (account) => account.username === adminSession.value.username
      ) || null
    );
  });
  const isAdminLoggedIn = computed(
    () => Boolean(currentAdmin.value?.active)
  );
  const isSuperadmin = computed(
    () => currentAdmin.value?.role === "superadmin"
  );
  const isAdminViewer = computed(
    () => currentAdmin.value?.role === "viewer"
  );
  const hasGlobalAdminScope = computed(
    () => isSuperadmin.value || isAdminViewer.value
  );
  const canEditAdmin = computed(
    () => Boolean(currentAdmin.value) && !isAdminViewer.value
  );
  const isOperator = computed(
    () => currentAdmin.value?.role === "operator"
  );
  const adminHospitalId = computed(
    () => currentAdmin.value?.hospitalId || ""
  );

  function persistInstitution() {
    writeStorage(STORAGE_KEYS.institutionAccounts, institutionAccounts.value);
    writeStorage(STORAGE_KEYS.users, users.value);
  }

  function persistAdmin() {
    writeStorage(STORAGE_KEYS.adminAccounts, adminAccounts.value);
    writeStorage(STORAGE_KEYS.adminSession, adminSession.value);
  }

  function rememberPortal(portal) {
    const next = portal === "admin" ? "admin" : portal === "client" ? "client" : "";
    lastPortal.value = next;
    if (next) writeStorage(STORAGE_KEYS.lastPortal, next);
    else removeStorage(STORAGE_KEYS.lastPortal);
  }

  function normalizePhone(phone) {
    return String(phone || "").replace(/\D/g, "").slice(0, 11);
  }

  function sendCode(phone) {
    if (isApiMode()) {
      lastError.value = "";
      return remoteAuth.sendCode(normalizePhone(phone)).then((result) => {
        if (!result.ok) {
          lastError.value = result.message;
          return false;
        }
        return true;
      });
    }
    lastError.value = "";
    const normalized = normalizePhone(phone);
    const account = institutionAccounts.value.find(
      (item) => item.phone === normalized && item.active !== false
    );
    if (!account) {
      lastError.value = "该手机号尚未开通机构账号，请联系北大医疗项目组。";
      return false;
    }
    return true;
  }

  function loginClient(phone, code) {
    if (isApiMode()) {
      lastError.value = "";
      return remoteAuth
        .loginClient(normalizePhone(phone), code)
        .then((result) => {
          if (!result.ok) {
            lastError.value = result.message;
            return { ok: false, message: result.message };
          }
          return applyRemoteClient(result.data);
        });
    }
    lastError.value = "";
    const normalized = normalizePhone(phone);
    const account = institutionAccounts.value.find(
      (item) => item.phone === normalized && item.active !== false
    );
    if (!account) {
      lastError.value = "该手机号尚未开通机构账号，请联系北大医疗项目组。";
      return { ok: false, message: lastError.value };
    }
    if (String(code || "") !== DEMO_CODE) {
      lastError.value = "验证码不正确，演示验证码为 888888。";
      return { ok: false, message: lastError.value };
    }
    let user = users.value.find((item) => item.phone === normalized);
    if (!user) {
      user = {
        ...account,
        profileCompleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      users.value = [user, ...users.value];
    }
    session.value = {
      role: "client",
      phone: normalized,
      at: new Date().toISOString()
    };
    writeStorage(STORAGE_KEYS.session, session.value);
    rememberPortal("client");
    persistInstitution();
    return {
      ok: true,
      profileCompleted: Boolean(user.profileCompleted && user.email)
    };
  }

  function logoutClient() {
    if (isApiMode()) {
      remoteAuth.logout();
      session.value = null;
      removeStorage(STORAGE_KEYS.session);
      rememberPortal("");
      return;
    }
    session.value = null;
    removeStorage(STORAGE_KEYS.session);
    rememberPortal("");
  }

  function updateProfile(patch) {
    if (isApiMode()) {
      if (!currentUser.value) {
        return Promise.resolve({ ok: false, message: "请先登录。" });
      }
      const localCheck = validateProfileDraft(patch);
      if (localCheck !== true) {
        return Promise.resolve({ ok: false, message: localCheck });
      }
      return remoteAuth.updateProfile(patch).then((result) => {
        if (!result.ok) return result;
        mergeClientProfile({ ...patch, ...result.data.profile });
        return { ok: true };
      });
    }
    if (!currentUser.value) {
      return { ok: false, message: "请先登录。" };
    }
    const localCheck = validateProfileDraft(patch);
    if (localCheck !== true) return { ok: false, message: localCheck };
    users.value = users.value.map((user) =>
      user.phone === currentUser.value.phone
        ? {
            ...user,
            ...patch,
            phone: user.phone,
            profileCompleted: true,
            updatedAt: new Date().toISOString()
          }
        : user
    );
    institutionAccounts.value = institutionAccounts.value.map((account) =>
      account.phone === currentUser.value.phone
        ? {
            ...account,
            ...patch,
            phone: account.phone,
            updatedAt: new Date().toISOString()
          }
        : account
    );
    persistInstitution();
    return { ok: true };
  }

  function loginAdmin(username, password) {
    if (isApiMode()) {
      lastError.value = "";
      return remoteAuth
        .loginAdmin(String(username || "").trim(), password)
        .then((result) => {
          if (!result.ok) {
            lastError.value = result.message;
            return { ok: false, message: result.message };
          }
          return applyRemoteAdmin(result.data.account);
        });
    }
    lastError.value = "";
    const account = adminAccounts.value.find(
      (item) => item.username === String(username || "").trim()
    );
    if (!account || account.password !== password) {
      lastError.value = "账号或密码不正确。";
      return { ok: false, message: lastError.value };
    }
    if (account.active === false) {
      lastError.value = "该账号已停用，请联系超级管理员。";
      return { ok: false, message: lastError.value };
    }
    adminSession.value = {
      username: account.username,
      role: account.role,
      hospitalId: account.hospitalId || "",
      at: new Date().toISOString()
    };
    writeStorage(STORAGE_KEYS.adminSession, adminSession.value);
    rememberPortal("admin");
    return { ok: true, account };
  }

  function logoutAdmin() {
    if (isApiMode()) {
      remoteAuth.logout();
      adminSession.value = null;
      removeStorage(STORAGE_KEYS.adminSession);
      rememberPortal("");
      return;
    }
    adminSession.value = null;
    removeStorage(STORAGE_KEYS.adminSession);
    rememberPortal("");
  }

  function validateAdminAccount(next, existingUsername = "") {
    const activeSuperadmins = adminAccounts.value.filter(
      (account) =>
        account.role === "superadmin" &&
        account.active !== false &&
        account.username !== existingUsername
    );
    if (
      next.role === "superadmin" &&
      next.active !== false &&
      activeSuperadmins.length === 0 &&
      next.username === existingUsername
    ) {
      return true;
    }
    if (existingUsername) {
      const existing = adminAccounts.value.find(
        (account) => account.username === existingUsername
      );
      const removingLastSuper =
        existing?.role === "superadmin" &&
        existing.active !== false &&
        (next.role !== "superadmin" || next.active === false) &&
        activeSuperadmins.length === 0;
      if (removingLastSuper) {
        return "系统必须至少保留一个启用的超级管理员。";
      }
      if (
        existing?.username === currentAdmin.value?.username &&
        next.active === false
      ) {
        return "不能停用当前登录的超级管理员账号。";
      }
    }
    return true;
  }

  function saveAdminAccount(draft) {
    if (currentAdmin.value && !canEditAdmin.value) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能新增、编辑或停用账号。"
      };
    }
    if (isApiMode()) {
      const localCheck = validateDraftBasics(draft, draft.password);
      if (localCheck !== true) {
        return Promise.resolve({ ok: false, message: localCheck });
      }
      return remoteAuth.saveAdminAccount(draft).then((result) => {
        if (!result.ok) return result;
        upsertAdminAccount(result.data.account);
        return { ok: true, account: result.data.account };
      });
    }
    const username = String(draft.username || "").trim();
    if (!username) return { ok: false, message: "请输入登录账号。" };
    const draftCheck = validateDraftBasics(draft, draft.password);
    if (draftCheck !== true) return { ok: false, message: draftCheck };
    const existing = adminAccounts.value.find(
      (account) => account.username === username
    );
    const role = normalizeAdminRole(draft.role);
    if (role !== "operator" && !isSuperadmin.value) {
      return {
        ok: false,
        message: "只有超级管理员可以配置平台账号和只读查看员。"
      };
    }
    const next = {
      ...existing,
      ...draft,
      username,
      role,
      hospitalId:
        role === "operator" ? String(draft.hospitalId || "") : "",
      active: draft.active !== false,
      password: draft.password || existing?.password,
      updatedAt: new Date().toISOString(),
      createdAt: existing?.createdAt || new Date().toISOString()
    };
    const check = validateAdminAccount(next, existing?.username || "");
    if (check !== true) return { ok: false, message: check };
    if (existing) {
      adminAccounts.value = adminAccounts.value.map((account) =>
        account.username === existing.username ? next : account
      );
    } else {
      adminAccounts.value = [...adminAccounts.value, next];
    }
    writeStorage(STORAGE_KEYS.adminAccounts, adminAccounts.value);
    if (adminSession.value?.username === username) {
      adminSession.value = {
        ...adminSession.value,
        role: next.role,
        hospitalId: next.hospitalId
      };
      writeStorage(STORAGE_KEYS.adminSession, adminSession.value);
    }
    return { ok: true, account: next };
  }

  function toggleAdminActive(username) {
    const account = adminAccounts.value.find(
      (item) => item.username === username
    );
    if (!account) return { ok: false, message: "账号不存在。" };
    return saveAdminAccount({ ...account, active: account.active === false });
  }

  function saveInstitutionAccount(draft) {
    if (currentAdmin.value && !canEditAdmin.value) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能维护机构账号。"
      };
    }
    if (isApiMode()) {
      const phone = normalizePhone(draft.phone);
      if (!/^1\d{10}$/.test(phone)) {
        return Promise.resolve({
          ok: false,
          message: "请输入正确的机构登录手机号。"
        });
      }
      if (!draft.name?.trim()) {
        return Promise.resolve({ ok: false, message: "请输入联系人姓名。" });
      }
      return remoteAuth.saveInstitutionAccount(draft).then((result) => {
        if (!result.ok) return result;
        upsertInstitutionAccount(result.data.account);
        return { ok: true, account: result.data.account };
      });
    }
    const phone = normalizePhone(draft.phone);
    if (!/^1\d{10}$/.test(phone)) {
      return { ok: false, message: "请输入正确的机构登录手机号。" };
    }
    if (!draft.name?.trim()) {
      return { ok: false, message: "请输入联系人姓名。" };
    }
    const existing = institutionAccounts.value.find(
      (item) => item.phone === phone
    );
    if (
      institutionAccounts.value.some(
        (item) => item.phone === phone && item.phone !== draft.originalPhone
      )
    ) {
      return { ok: false, message: "该手机号已开通机构账号。" };
    }
    const next = {
      ...existing,
      ...draft,
      phone,
      name: draft.name.trim(),
      active: draft.active !== false,
      updatedAt: new Date().toISOString(),
      createdAt: existing?.createdAt || new Date().toISOString()
    };
    if (existing) {
      institutionAccounts.value = institutionAccounts.value.map((item) =>
        item.phone === existing.phone ? next : item
      );
      users.value = users.value.map((user) =>
        user.phone === existing.phone
          ? { ...user, name: next.name, active: next.active }
          : user
      );
    } else {
      institutionAccounts.value = [next, ...institutionAccounts.value];
    }
    persistInstitution();
    return { ok: true, account: next };
  }

  function toggleInstitutionActive(phone) {
    if (currentAdmin.value && !canEditAdmin.value) {
      return {
        ok: false,
        message: "当前为只读账号，仅可查看，不能启用或停用账号。"
      };
    }
    if (isApiMode()) {
      const account = institutionAccounts.value.find(
        (item) => item.phone === phone
      );
      if (!account) {
        return Promise.resolve({ ok: false, message: "机构账号不存在。" });
      }
      return saveInstitutionAccount({
        ...account,
        originalPhone: phone,
        active: account.active === false
      });
    }
    const account = institutionAccounts.value.find(
      (item) => item.phone === phone
    );
    if (!account) return { ok: false, message: "机构账号不存在。" };
    const next = { ...account, active: account.active === false };
    institutionAccounts.value = institutionAccounts.value.map((item) =>
      item.phone === phone ? next : item
    );
    persistInstitution();
    if (!next.active && session.value?.phone === phone) logoutClient();
    return { ok: true };
  }

  function validateProfileDraft(patch) {
    const required = ["name", "orgName", "orgType", "contactPhone", "email"];
    const missing = required.find((key) => !String(patch[key] || "").trim());
    if (missing) return "请完善必填资料。";
    if (!/^1\d{10}$/.test(String(patch.contactPhone))) {
      return "请输入正确的联系人手机号。";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(patch.email))) {
      return "请输入正确的通知邮箱。";
    }
    return true;
  }

  function validateDraftBasics(draft, password) {
    if (!draft.name?.trim()) return "请输入姓名。";
    if (!/^1\d{10}$/.test(String(draft.phone || ""))) {
      return "请输入正确的手机号。";
    }
    if (draft.role === "operator" && !draft.hospitalId) {
      return "医院运营必须绑定医院。";
    }
    if (!password && !draft.username) return "新账号必须设置密码。";
    return true;
  }

  function mergeClientProfile(patch) {
    const phone = currentUser.value?.phone;
    if (!phone) return;
    users.value = users.value.map((user) =>
      user.phone === phone
        ? {
            ...user,
            ...patch,
            phone,
            profileCompleted: true,
            updatedAt: new Date().toISOString()
          }
        : user
    );
    institutionAccounts.value = institutionAccounts.value.map((account) =>
      account.phone === phone
        ? { ...account, ...patch, phone, updatedAt: new Date().toISOString() }
        : account
    );
  }

  function applyRemoteClient(data) {
    const user = data?.user || {};
    const phone = normalizePhone(user.phone || session.value?.phone);
    if (!phone) {
      lastError.value = "登录信息缺失，请重新登录。";
      return { ok: false, message: lastError.value };
    }
    const profile = {
      ...user,
      phone,
      role: "client",
      profileCompleted: Boolean(data.profileCompleted ?? user.profileCompleted),
      active: user.active !== false
    };
    users.value = [
      profile,
      ...users.value.filter((item) => item.phone !== phone)
    ];
    institutionAccounts.value = [
      { ...profile, profileCompleted: undefined },
      ...institutionAccounts.value.filter((item) => item.phone !== phone)
    ];
    session.value = { role: "client", phone, at: new Date().toISOString() };
    writeStorage(STORAGE_KEYS.session, session.value);
    rememberPortal("client");
    return { ok: true, profileCompleted: profile.profileCompleted };
  }

  function applyRemoteAdmin(account) {
    const source = account || {};
    const username = String(source.username || "").trim();
    if (!username) {
      lastError.value = "院方账号信息缺失，请联系管理员。";
      return { ok: false, message: lastError.value };
    }
    const profile = {
      ...source,
      username,
      role: normalizeAdminRole(source.role),
      hospitalId:
        source.role === "operator" ? String(source.hospitalId || "") : "",
      active: source.active !== false
    };
    upsertAdminAccount(profile);
    adminSession.value = {
      username,
      role: profile.role,
      hospitalId: profile.hospitalId,
      at: new Date().toISOString()
    };
    writeStorage(STORAGE_KEYS.adminSession, adminSession.value);
    rememberPortal("admin");
    if (["superadmin", "viewer"].includes(profile.role)) hydrateAdminData();
    return { ok: true, account: profile };
  }

  function upsertAdminAccount(account) {
    if (!account?.username) return;
    const normalized = {
      ...account,
      username: String(account.username).trim(),
      role: normalizeAdminRole(account.role),
      active: account.active !== false
    };
    adminAccounts.value = [
      normalized,
      ...adminAccounts.value.filter(
        (item) => item.username !== normalized.username
      )
    ];
    writeStorage(STORAGE_KEYS.adminAccounts, adminAccounts.value);
  }

  function upsertInstitutionAccount(account) {
    if (!account?.phone) return;
    const phone = normalizePhone(account.phone);
    if (!phone) return;
    institutionAccounts.value = [
      { ...account, phone },
      ...institutionAccounts.value.filter((item) => item.phone !== phone)
    ];
    writeStorage(
      STORAGE_KEYS.institutionAccounts,
      institutionAccounts.value
    );
  }

  /** 超级管理员账号管理页需要的人员白名单与运营账号数据 */
  async function hydrateAdminData() {
    if (!isApiMode() || !hasGlobalAdminScope.value) return { ok: true };
    try {
      const [institutions, operators] = await Promise.all([
        adminApi.institutions(),
        adminApi.operators()
      ]);
      institutionAccounts.value = listOf(institutions).map((item) =>
        camelize(item)
      );
      adminAccounts.value = listOf(operators).map((item) => camelize(item));
      writeStorage(
        STORAGE_KEYS.institutionAccounts,
        institutionAccounts.value
      );
      writeStorage(STORAGE_KEYS.adminAccounts, adminAccounts.value);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: error?.message || "账号数据加载失败。" };
    }
  }

  function hydrate() {
    if (isApiMode()) {
      return remoteAuth.session().then(async (result) => {
        if (!result.ok || !result.data?.role) {
          session.value = null;
          adminSession.value = null;
          removeStorage(STORAGE_KEYS.session);
          removeStorage(STORAGE_KEYS.adminSession);
          rememberPortal("");
          return { ok: false, message: result.message || "" };
        }
        if (result.data.role === "admin") {
          applyRemoteAdmin(result.data.admin);
        } else {
          applyRemoteClient({ user: result.data.user, ...result.data });
        }
        return { ok: true, role: result.data.role };
      });
    }
    if (
      session.value?.phone &&
      !institutionAccounts.value.some(
        (account) =>
          account.phone === session.value.phone && account.active !== false
      )
    ) {
      logoutClient();
    }
    if (
      adminSession.value?.username &&
      !adminAccounts.value.some(
        (account) =>
          account.username === adminSession.value.username &&
          account.active !== false
      )
    ) {
      logoutAdmin();
    }
  }

  /** 401 时只清理本地态，不再回调登出接口，避免循环请求。 */
  function clearLocalSession() {
    session.value = null;
    adminSession.value = null;
    removeStorage(STORAGE_KEYS.session);
    removeStorage(STORAGE_KEYS.adminSession);
    rememberPortal("");
  }

  function createAccountDraft() {
    return {
      phone: "",
      name: "",
      orgName: "",
      orgType: "保险公司",
      title: "",
      contactPhone: "",
      email: "",
      province: "",
      city: "",
      active: true,
      id: uid("ACCOUNT")
    };
  }

  return {
    users,
    institutionAccounts,
    session,
    adminAccounts,
    adminSession,
    lastPortal,
    lastError,
    currentUser,
    currentAdmin,
    isClientLoggedIn,
    isAdminLoggedIn,
    isSuperadmin,
    isAdminViewer,
    hasGlobalAdminScope,
    canEditAdmin,
    isOperator,
    adminHospitalId,
    normalizePhone,
    sendCode,
    loginClient,
    logoutClient,
    updateProfile,
    loginAdmin,
    logoutAdmin,
    rememberPortal,
    saveAdminAccount,
    toggleAdminActive,
    validateAdminAccount,
    saveInstitutionAccount,
    toggleInstitutionActive,
    hydrateAdminData,
    hydrate,
    clearLocalSession,
    createAccountDraft
  };
});
