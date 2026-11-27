import { computed, ref } from "vue";
import { defineStore } from "pinia";
import {
  DEMO_CODE,
  STORAGE_KEYS
} from "@/constants";
import { readStorage, removeStorage, writeStorage } from "@/repositories/storage";
import { uid } from "@/utils/date";

export const useSessionStore = defineStore("session", () => {
  const users = ref(readStorage(STORAGE_KEYS.users, []));
  const institutionAccounts = ref(
    readStorage(STORAGE_KEYS.institutionAccounts, [])
  );
  const session = ref(readStorage(STORAGE_KEYS.session, null));
  const adminAccounts = ref(readStorage(STORAGE_KEYS.adminAccounts, []));
  const adminSession = ref(readStorage(STORAGE_KEYS.adminSession, null));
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

  function normalizePhone(phone) {
    return String(phone || "").replace(/\D/g, "").slice(0, 11);
  }

  function sendCode(phone) {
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
    persistInstitution();
    return {
      ok: true,
      profileCompleted: Boolean(user.profileCompleted && user.email)
    };
  }

  function logoutClient() {
    session.value = null;
    removeStorage(STORAGE_KEYS.session);
  }

  function updateProfile(patch) {
    if (!currentUser.value) {
      return { ok: false, message: "请先登录。" };
    }
    const required = ["name", "orgName", "orgType", "contactPhone", "email"];
    const missing = required.find((key) => !String(patch[key] || "").trim());
    if (missing) return { ok: false, message: "请完善必填资料。" };
    if (!/^1\d{10}$/.test(String(patch.contactPhone))) {
      return { ok: false, message: "请输入正确的联系人手机号。" };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(patch.email))) {
      return { ok: false, message: "请输入正确的通知邮箱。" };
    }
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
    return { ok: true, account };
  }

  function logoutAdmin() {
    adminSession.value = null;
    removeStorage(STORAGE_KEYS.adminSession);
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
    const username = String(draft.username || "").trim();
    if (!username) return { ok: false, message: "请输入登录账号。" };
    if (!draft.name?.trim()) return { ok: false, message: "请输入姓名。" };
    if (!/^1\d{10}$/.test(String(draft.phone || ""))) {
      return { ok: false, message: "请输入正确的手机号。" };
    }
    if (draft.role === "operator" && !draft.hospitalId) {
      return { ok: false, message: "医院运营必须绑定医院。" };
    }
    const existing = adminAccounts.value.find(
      (account) => account.username === username
    );
    if (!draft.password && !existing) {
      return { ok: false, message: "新账号必须设置密码。" };
    }
    const next = {
      ...existing,
      ...draft,
      username,
      role: draft.role === "superadmin" ? "superadmin" : "operator",
      hospitalId:
        draft.role === "superadmin" ? "" : String(draft.hospitalId || ""),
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

  function hydrate() {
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
    lastError,
    currentUser,
    currentAdmin,
    isClientLoggedIn,
    isAdminLoggedIn,
    isSuperadmin,
    isOperator,
    adminHospitalId,
    normalizePhone,
    sendCode,
    loginClient,
    logoutClient,
    updateProfile,
    loginAdmin,
    logoutAdmin,
    saveAdminAccount,
    toggleAdminActive,
    validateAdminAccount,
    saveInstitutionAccount,
    toggleInstitutionActive,
    hydrate,
    createAccountDraft
  };
});
