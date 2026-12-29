import { expect, test } from "@playwright/test";
import {
  chooseAppSelect,
  DEMO_CLIENT,
  expectCleanRuntime,
  loginAdmin,
  loginClient,
  loginViewer,
  monitorRuntime,
  openAdminTab
} from "./helpers";

test.describe("API mode with contract-compatible Mock server", () => {
  test("production login hides demo helpers and keeps the session after reload", async ({
    page
  }) => {
    const runtime = monitorRuntime(page);
    await page.goto("/pku-vue/#/login");

    await expect(page.locator("#login-phone")).toBeVisible();
    await expect(page.locator(".demo-login")).toHaveCount(0);
    await expect(page.locator(".field-help")).toHaveCount(0);

    await loginClient(page);
    await page.goto("/pku-vue/#/experts");
    await expect(page.locator(".expert-card").first()).toBeVisible();

    await page.goto("/pku-vue/#/me");
    await expect(page.locator(".me-screen")).toBeVisible();
    await expect(page.locator(".profile-hero__phone")).toContainText(
      DEMO_CLIENT.phone
    );
    await page.reload();
    await expect(page.locator(".me-screen")).toBeVisible();
    await expect(page.locator(".profile-hero__phone")).toContainText(
      DEMO_CLIENT.phone
    );

    await expectCleanRuntime(runtime);
  });

  test("admin API session restores, hospital scope is available, and slots load", async ({
    page
  }) => {
    const runtime = monitorRuntime(page);
    await page.goto("/pku-vue/#/admin/login");
    await expect(page.locator(".admin-login__demo")).toHaveCount(0);
    await loginAdmin(page);

    await expect(page.locator(".admin-scope .app-select__control")).toBeVisible();
    await page.locator(".admin-scope .app-select__control").click();
    await expect
      .poll(
        () => page.locator('.app-select-sheet [role="option"]').count(),
        { timeout: 8_000 }
      )
      .toBeGreaterThan(8);
    await page.locator(".app-select-backdrop").click({ position: { x: 10, y: 10 } });

    await openAdminTab(page, "号源");
    await expect(page.locator(".admin-page-head h1")).toHaveText("号源配置");
    await chooseAppSelect(page, ".admin-scope", "北京大学国际医院");
    await expect(page.locator(".slot-calendar")).toBeVisible();
    await page.reload();
    await expect(page.locator(".slot-calendar")).toBeVisible();
    await expect(page.locator(".admin-scope .app-select__value")).toContainText(
      "北京大学国际医院"
    );

    await expectCleanRuntime(runtime);
  });

  test("admin API session remains the startup entry after a client login", async ({
    page
  }) => {
    await loginClient(page);
    await loginAdmin(page);

    const reopened = await page.context().newPage();
    await reopened.goto("/pku-vue/#/");
    await expect(reopened).toHaveURL(/\/admin\/appointments/);
    await expect(reopened.locator(".admin-page-head h1")).toHaveText(
      "预约管理"
    );

    await reopened.reload();
    await expect(reopened).toHaveURL(/\/admin\/appointments/);
    await expect(reopened.locator(".admin-page-head h1")).toHaveText(
      "预约管理"
    );
    await reopened.close();
  });

  test("server rejects writes from the readonly group viewer", async ({ page }) => {
    await loginViewer(page);
    const response = await page.evaluate(async () => {
      const result = await fetch("http://127.0.0.1:4188/api/v1/admin/experts", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "只读越权测试" })
      });
      return { status: result.status, body: await result.json() };
    });
    expect(response.status).toBe(403);
    expect(response.body.code).toBe("READONLY_ACCOUNT");

    const session = await page.evaluate(async () => {
      const result = await fetch(
        "http://127.0.0.1:4188/api/v1/auth/session",
        { credentials: "include" }
      );
      return result.json();
    });
    expect(session.data.admin.role).toBe("viewer");
  });

  test("server rejects a new demand without a target hospital", async ({
    page
  }) => {
    await loginClient(page);
    const response = await page.evaluate(async () => {
      const result = await fetch("http://127.0.0.1:4188/api/v1/demands", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "group",
          serviceType: "讲座",
          province: "北京市",
          city: "北京市",
          participants: "企业员工",
          estimatedPeople: 50,
          topic: "缺少目标医院"
        })
      });
      return { status: result.status, body: await result.json() };
    });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("TARGET_HOSPITAL_REQUIRED");
  });

  test("client can cancel an own demand and server records the cancellation", async ({
    page
  }) => {
    await loginClient(page);
    const result = await page.evaluate(async () => {
      const createdResponse = await fetch(
        "http://127.0.0.1:4188/api/v1/demands",
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            targetType: "hospital",
            targetHospitalId: "pkuih",
            targetHospitalName: "北京大学国际医院",
            serviceType: "讲座",
            province: "北京市",
            city: "北京市",
            participants: "企业员工",
            estimatedPeople: 50,
            topic: "接口取消提需验收"
          })
        }
      );
      const created = await createdResponse.json();
      const cancelResponse = await fetch(
        `http://127.0.0.1:4188/api/v1/demands/${created.data.id}/cancel`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: "接口自动化验收" })
        }
      );
      return {
        createdStatus: createdResponse.status,
        cancelStatus: cancelResponse.status,
        cancelled: await cancelResponse.json()
      };
    });

    expect(result.createdStatus).toBe(200);
    expect(result.cancelStatus).toBe(200);
    expect(result.cancelled.data.status).toBe("cancelled");
    expect(result.cancelled.data.cancelReason).toBe("接口自动化验收");
    expect(result.cancelled.data.cancelledBy.role).toBe("client");
  });

  test("server blocks cancelling closed demands and matching cancelled demands", async ({
    page
  }) => {
    await loginClient(page);
    const result = await page.evaluate(async () => {
      const base = "http://127.0.0.1:4188/api/v1";
      const send = async (path, method = "GET", payload) => {
        const response = await fetch(`${base}${path}`, {
          method,
          credentials: "include",
          headers: payload ? { "Content-Type": "application/json" } : undefined,
          body: payload ? JSON.stringify(payload) : undefined
        });
        return { status: response.status, body: await response.json() };
      };
      const draft = (topic) => ({
        targetType: "hospital",
        targetHospitalId: "pkuih",
        targetHospitalName: "北京大学国际医院",
        serviceType: "讲座",
        province: "北京市",
        city: "北京市",
        participants: "企业员工",
        estimatedPeople: 50,
        topic
      });

      const first = await send("/demands", "POST", draft("已关闭提需取消校验"));
      await send("/auth/admin/login", "POST", {
        username: "admin",
        password: "pkuih2026"
      });
      const closed = await send(`/demands/${first.body.data.id}/close`, "POST", {
        reason: "接口自动化关闭"
      });
      await send("/auth/institution/login", "POST", {
        phone: "13800000001",
        code: "888888"
      });
      const cancelClosed = await send(
        `/demands/${first.body.data.id}/cancel`,
        "POST",
        { reason: "不应成功" }
      );

      const second = await send("/demands", "POST", draft("已取消提需匹配校验"));
      const cancelled = await send(
        `/demands/${second.body.data.id}/cancel`,
        "POST",
        { reason: "接口自动化取消" }
      );
      await send("/auth/admin/login", "POST", {
        username: "admin",
        password: "pkuih2026"
      });
      const matchCancelled = await send(
        `/demands/${second.body.data.id}/match`,
        "POST",
        {
          doctorId: "director-05",
          doctorName: "徐超",
          date: "2099-12-31"
        }
      );
      const after = await send(`/demands/${second.body.data.id}`);
      return {
        closedStatus: closed.status,
        cancelClosed,
        cancelledStatus: cancelled.status,
        matchCancelled,
        finalStatus: after.body.data.status,
        finalMatched: after.body.data.matched || null
      };
    });

    expect(result.closedStatus).toBe(200);
    expect(result.cancelClosed.status).toBe(409);
    expect(result.cancelClosed.body.code).toBe("DEMAND_CLOSED");
    expect(result.cancelledStatus).toBe(200);
    expect(result.matchCancelled.status).toBe(409);
    expect(result.matchCancelled.body.code).toBe("DEMAND_CANCELLED");
    expect(result.finalStatus).toBe("cancelled");
    expect(result.finalMatched).toBeNull();
  });
});
