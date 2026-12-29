export const ENDPOINTS = Object.freeze({
  bootstrap: "/bootstrap",
  auth: {
    sendCode: "/auth/institution/sms-code",
    loginClient: "/auth/institution/login",
    loginAdmin: "/auth/admin/login",
    session: "/auth/session",
    csrf: "/auth/csrf",
    logout: "/auth/logout"
  },
  profile: "/institution/profile",
  hospitals: {
    list: "/hospitals",
    adminList: "/admin/hospitals",
    create: "/admin/hospitals",
    update: "/admin/hospitals/:id"
  },
  experts: {
    list: "/experts",
    detail: "/experts/:id",
    adminList: "/admin/experts",
    create: "/admin/experts",
    update: "/admin/experts/:id",
    remove: "/admin/experts/:id"
  },
  slots: {
    list: "/slots",
    batch: "/slots/batch"
  },
  themes: {
    list: "/themes",
    detail: "/themes/:id",
    upsert: "/admin/hospitals/:hospitalId/themes/:month"
  },
  appointments: {
    list: "/appointments",
    detail: "/appointments/:id",
    create: "/appointments",
    accept: "/appointments/:id/accept",
    plan: "/appointments/:id/plan",
    confirm: "/appointments/:id/confirm",
    revision: "/appointments/:id/revisions",
    location: "/appointments/:id/location",
    cancel: "/appointments/:id/cancel",
    complete: "/appointments/:id/complete",
    internalNote: "/appointments/:id/internal-note"
  },
  demands: {
    list: "/demands",
    detail: "/demands/:id",
    create: "/demands",
    contact: "/demands/:id/contact",
    match: "/demands/:id/match",
    cancel: "/demands/:id/cancel",
    close: "/demands/:id/close"
  },
  accounts: {
    institutions: "/admin/institution-accounts",
    institution: "/admin/institution-accounts/:phone",
    operators: "/admin/operator-accounts",
    operator: "/admin/operator-accounts/:username"
  },
  templates: {
    list: "/plan-templates",
    create: "/plan-templates",
    update: "/plan-templates/:id",
    remove: "/plan-templates/:id"
  },
  posters: {
    list: "/marketing/posters",
    create: "/marketing/posters",
    update: "/marketing/posters/:id",
    remove: "/marketing/posters/:id"
  },
  files: {
    presign: "/files/presign",
    signedUrl: "/files/:id/url"
  },
  notifications: {
    list: "/notifications",
    markSent: "/notifications"
  }
});
