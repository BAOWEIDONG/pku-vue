import { expect } from "@playwright/test";

export const DEMO_CLIENT = Object.freeze({
  phone: "13800000001",
  code: "888888"
});

export const DEMO_ADMIN = Object.freeze({
  username: "admin",
  password: "pkuih2026"
});

export const DEMO_VIEWER = Object.freeze({
  username: "observer",
  password: "pkuih2026"
});

export function monitorRuntime(page) {
  const errors = [];
  const badResponses = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("response", (response) => {
    const url = response.url();
    if (response.status() >= 400 && !url.includes("favicon")) {
      badResponses.push(`${response.status()} ${url}`);
    }
  });
  return { errors, badResponses };
}

export async function expectCleanRuntime(monitor) {
  await expect.poll(() => monitor.errors, { timeout: 3_000 }).toEqual([]);
  await expect.poll(() => monitor.badResponses, { timeout: 3_000 }).toEqual([]);
}

export async function openClientLogin(page) {
  await page.goto("/pku-vue/#/login");
  await expect(page.locator("#login-phone")).toBeVisible();
}

export async function loginDemoClient(page) {
  await openClientLogin(page);
  await page.locator(".demo-login").click();
  await expect(page).not.toHaveURL(/\/login/);
  await expect(page.locator(".topbar__login")).toHaveCount(0);
}

export async function loginClient(page) {
  await openClientLogin(page);
  await page.locator("#login-phone").fill(DEMO_CLIENT.phone);
  await page.locator("#login-code").fill(DEMO_CLIENT.code);
  await page.locator(".check-row input").check();
  await page.locator(".auth-submit").click();
  await expect(page).not.toHaveURL(/\/login/);
  await expect(page.locator(".topbar__login")).toHaveCount(0);
}

export async function loginAdmin(page) {
  await page.goto("/pku-vue/#/admin/login");
  await page.locator("#admin-username").fill(DEMO_ADMIN.username);
  await page.locator("#admin-password").fill(DEMO_ADMIN.password);
  await page.locator('button[type="submit"]').click();
  await expect(page.locator(".admin-page-head h1")).toHaveText("预约管理");
}

export async function loginViewer(page) {
  await page.goto("/pku-vue/#/admin/login");
  await page.locator("#admin-username").fill(DEMO_VIEWER.username);
  await page.locator("#admin-password").fill(DEMO_VIEWER.password);
  await page.locator('button[type="submit"]').click();
  await expect(page.locator(".admin-readonly-banner")).toBeVisible();
  await expect(page.locator(".admin-page-head h1")).toHaveText("预约管理");
}

export async function openAdminTab(page, label) {
  await page.getByRole("tab", { name: new RegExp(label) }).click();
}

export async function chooseAppSelect(page, rootSelector, optionLabel) {
  await page.locator(`${rootSelector} .app-select__control`).click();
  const sheet = page.locator(".app-select-sheet");
  await expect(sheet).toBeVisible();
  await sheet
    .locator('[role="option"]')
    .filter({ hasText: optionLabel })
    .first()
    .click();
  await expect(sheet).toHaveCount(0);
}
