import { expect, test } from "@playwright/test";
import {
  chooseAppSelect,
  expectCleanRuntime,
  loginAdmin,
  loginDemoClient,
  monitorRuntime,
  openAdminTab
} from "./helpers";

test.describe("Demo mode core journeys", () => {
  test("home renders, expert browsing works, and sticky filters stay pinned", async ({
    page
  }) => {
    const runtime = monitorRuntime(page);
    await page.goto("/pku-vue/");

    await expect(page.locator(".hero h1")).toContainText("把医学专家");
    await expect(page.locator(".hero-hospital")).toBeVisible();
    await page.locator(".hero-hospital .app-select__control").click();
    await expect(page.locator('.app-select-sheet [role="option"]')).toHaveCount(9);
    await page.locator('.app-select-sheet [role="option"]').first().click();
    await expect(page.locator(".hero__metrics strong").first()).not.toHaveText("");

    await page.getByRole("link", { name: "浏览专家库" }).click();
    await expect(page.locator(".experts-screen")).toBeVisible();
    await expect(page.locator(".expert-card").first()).toBeVisible();

    const sticky = page.locator(".expert-sticky-switch");
    await expect(sticky).toHaveCSS("position", "sticky");
    const top = await sticky.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).top)
    );
    expect(Number.isFinite(top)).toBeTruthy();

    await expectCleanRuntime(runtime);
  });

  test("client login persists and expert detail restores previous scroll", async ({
    page
  }) => {
    const runtime = monitorRuntime(page);
    await loginDemoClient(page);

    await page.goto("/pku-vue/#/experts");
    await page.locator(".segmented--scope button").nth(1).click();
    await expect
      .poll(() => page.locator(".expert-card").count(), { timeout: 8_000 })
      .toBeGreaterThan(5);
    await page.waitForTimeout(300);
    await page.evaluate(() => window.scrollTo(0, 760));
    await page.waitForTimeout(250);
    const previousTop = await page.evaluate(() => window.scrollY);
    expect(previousTop).toBeGreaterThan(200);

    await page
      .locator(".expert-card")
      .nth(4)
      .evaluate((element) => element.click());
    await expect(page.locator(".doctor-sheet")).toBeVisible();
    await page.locator(".doctor-sheet button[aria-label='关闭']").click();

    await expect(page).toHaveURL(/#\/experts(?:\?.*)?$/);
    await expect(page.locator(".expert-card").nth(4)).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 5_000 })
      .toBeGreaterThan(200);

    await page.goto("/pku-vue/#/me");
    await expect(page.locator(".me-screen")).toBeVisible();
    await expect(page.locator(".profile-hero__phone")).toContainText("13800000001");
    await page.reload();
    await expect(page.locator(".me-screen")).toBeVisible();
    await expect(page.locator(".profile-hero__phone")).toContainText("13800000001");

    await expectCleanRuntime(runtime);
  });

  test("admin login persists, hospital scope is isolated, and slot save refreshes the calendar", async ({
    page
  }) => {
    const runtime = monitorRuntime(page);
    await loginAdmin(page);

    await expect(page.locator(".admin-scope .app-select__control")).toBeVisible();
    await chooseAppSelect(page, ".admin-scope", "北京大学国际医院");
    await expect(page.locator(".admin-scope .app-select__value")).toContainText(
      "北京大学国际医院"
    );

    await openAdminTab(page, "号源");
    await expect(page.locator(".admin-page-head h1")).toHaveText("号源配置");
    await chooseAppSelect(page, ".admin-scope", "北京大学国际医院");
    await expect(page.locator(".slot-calendar")).toBeVisible();

    const editableCell = page.locator(".slot-cell.has-capacity:not([disabled])").first();
    await expect(editableCell).toBeVisible();
    await editableCell.click();
    await expect(page.locator(".slot-savebar")).toContainText("未保存");
    await page.getByRole("button", { name: "统一保存" }).click();
    await expect(page.locator(".slot-savebar")).toContainText("暂无修改");

    await page.reload();
    await expect(page.locator(".admin-page-head h1")).toHaveText("号源配置");
    await expect(page.locator(".slot-calendar")).toBeVisible();
    await expect(page.locator(".admin-scope .app-select__value")).toContainText(
      "北京大学国际医院"
    );

    await openAdminTab(page, "预约");
    await expect(page.locator(".admin-page-head h1")).toHaveText("预约管理");
    await expect(page.locator(".admin-scope .app-select__value")).toContainText(
      "北京大学国际医院"
    );

    await expectCleanRuntime(runtime);
  });

  test("startup entry follows the stored role without breaking the client", async ({
    page
  }) => {
    await loginAdmin(page);
    await page.goto("/pku-vue/#/");
    await page.reload();
    await expect(page).toHaveURL(/\/admin\/appointments/);
    await expect(page.locator(".admin-page-head h1")).toHaveText("预约管理");

    await page
      .locator(".admin-topbar__actions button[aria-label='返回客户端']")
      .click();
    await expect(page).toHaveURL(/\/pku-vue\/#\/$/);
    await expect(page.locator(".hero h1")).toContainText("把医学专家");

    await loginDemoClient(page);
    await page.goto("/pku-vue/#/");
    await page.reload();
    await expect(page.locator(".hero h1")).toContainText("把医学专家");
  });
});
