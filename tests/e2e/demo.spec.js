import { expect, test } from "@playwright/test";
import {
  chooseAppSelect,
  expectCleanRuntime,
  loginAdmin,
  loginDemoClient,
  loginViewer,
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

  test("booking sections share the same width and template picker keeps text clear of its icon", async ({
    page
  }) => {
    await loginDemoClient(page);
    await page.goto("/pku-vue/#/booking");
    await expect(page.locator(".booking-steps")).toBeVisible();
    await expect(page.locator(".flow-section").first()).toBeVisible();

    const widths = await page.evaluate(() => {
      const steps = document.querySelector(".booking-steps").getBoundingClientRect();
      const section = document.querySelector(".flow-section").getBoundingClientRect();
      return {
        stepsLeft: steps.left,
        stepsRight: steps.right,
        sectionLeft: section.left,
        sectionRight: section.right
      };
    });
    expect(Math.abs(widths.stepsLeft - widths.sectionLeft)).toBeLessThan(1);
    expect(Math.abs(widths.stepsRight - widths.sectionRight)).toBeLessThan(1);
    await expect(page.locator('.field input[placeholder*="活动详细地点"]')).toBeVisible();

    await loginAdmin(page);
    await page.goto("/pku-vue/#/admin/appointments/BD-DEMO-04");
    const templateLayout = await page.locator(".template-picker").evaluate((picker) => {
      const value = picker.querySelector(".app-select__value").getBoundingClientRect();
      const icon = picker.querySelector(".app-select__chevron").getBoundingClientRect();
      const title = picker
        .closest(".form-section-title-row")
        .querySelector("h2")
        .getBoundingClientRect();
      const control = picker.querySelector(".app-select__control").getBoundingClientRect();
      return {
        valueRight: value.right,
        iconLeft: icon.left,
        iconTop: icon.top,
        titleRight: title.right,
        pickerLeft: control.left
      };
    });
    expect(templateLayout.valueRight).toBeLessThanOrEqual(templateLayout.iconLeft);
    expect(templateLayout.pickerLeft).toBeGreaterThan(templateLayout.titleRight);
    expect(templateLayout.iconTop).toBeGreaterThan(0);
  });

  test("admin lists keep consistent spacing between summary, filters and cards", async ({
    page
  }) => {
    await loginAdmin(page);
    const expectVerticalGap = async (topSelector, bottomSelector, minimum) => {
      const topLocator = page.locator(topSelector).first();
      const bottomLocator = page.locator(bottomSelector).first();
      await expect(topLocator).toBeVisible();
      await expect(bottomLocator).toBeVisible();
      await expect
        .poll(async () => {
          const top = await topLocator.evaluate((element) => {
            const rect = element.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom };
          });
          const bottom = await bottomLocator.evaluate((element) => {
            const rect = element.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom };
          });
          return bottom.top - top.bottom;
        })
        .toBeGreaterThanOrEqual(minimum);
    };

    await page.goto("/pku-vue/#/admin/demands");
    await expect(page.locator(".admin-record-list .admin-record").first()).toBeVisible();
    await expectVerticalGap(
      ".admin-stats .admin-stat",
      ".filter-scroll--admin .chip",
      18
    );
    await expectVerticalGap(
      ".filter-scroll--admin .chip",
      ".admin-record-list .admin-record",
      18
    );

    await page.goto("/pku-vue/#/admin/appointments");
    await expect(page.locator(".admin-record-list .admin-record").first()).toBeVisible();
    await expectVerticalGap(
      ".admin-owner-filter",
      ".filter-scroll--admin .chip",
      18
    );
    await expectVerticalGap(
      ".filter-scroll--admin .chip",
      ".admin-record-list .admin-record",
      18
    );

    const scopedPages = [
      ["experts", ".admin-hint", ".doctor-admin-card"],
      ["themes", ".admin-hint", ".admin-theme-card"],
      ["templates", ".admin-hint", ".plan-template-card"]
    ];
    for (const [route, hint, card] of scopedPages) {
      await page.goto(`/pku-vue/#/admin/${route}`);
      await chooseAppSelect(page, ".admin-scope", "北京大学国际医院");
      await expect(page.locator(card).first()).toBeVisible();
      await expectVerticalGap(hint, card, 12);
    }

    await page.goto("/pku-vue/#/admin/slots");
    await chooseAppSelect(page, ".admin-scope", "北京大学国际医院");
    await expect(page.locator(".slot-doctor-search")).toBeVisible();
    await expectVerticalGap(
      ".slot-doctor-rail__head",
      ".slot-doctor-search",
      8
    );

    await page.goto("/pku-vue/#/admin/institutions");
    await expect(page.locator(".account-row").first()).toBeVisible();
    await expectVerticalGap(".institution-account-note", ".account-row", 12);

    await page.goto("/pku-vue/#/admin/marketing");
    await expect(page.locator(".poster-card").first()).toBeVisible();
    await expectVerticalGap(".marketing-hero", ".poster-card", 12);
  });

  test("new demand requires an explicitly selected target hospital", async ({
    page
  }) => {
    await loginDemoClient(page);
    await page.goto("/pku-vue/#/demands/new?hospitalId=pkuih");

    const screen = page.locator(".demand-new-screen");
    await expect(screen).toBeVisible();
    await expect(screen.getByText("集团企康办", { exact: true })).toHaveCount(0);

    const hospitalSelect = screen
      .locator(".demand-form-card")
      .first()
      .locator(".app-select__control");
    const submit = page.getByRole("button", { name: /提交提需/ });
    await expect(hospitalSelect).toContainText("请选择目标医院");
    await expect(submit).toBeDisabled();

    await hospitalSelect.click();
    await page
      .locator('.app-select-sheet [role="option"]')
      .filter({ hasText: "北京大学国际医院" })
      .first()
      .click();
    await expect(hospitalSelect).toContainText("北京大学国际医院");
    await expect(submit).toBeEnabled();

    await screen
      .locator('input[placeholder*="高净值客户体检报告解读"]')
      .fill("自动化验收提需");
    await screen
      .locator('input[placeholder="如：企业员工"]')
      .fill("企业员工");
    await screen.locator('input[type="number"]').fill("50");
    await submit.click();
    await expect(page).toHaveURL(/\/demands\/RQ-/);

    const saved = await page.evaluate(() => {
      const demands = JSON.parse(
        localStorage.getItem("pku_vue_h6_demands") || "[]"
      );
      return demands[0];
    });
    expect(saved.targetType).toBe("hospital");
    expect(saved.targetHospitalId).toBe("pkuih");
    expect(saved.targetHospitalName).toBe("北京大学国际医院");
  });

  test("admin appointment detail shows the booked doctor below the expected date", async ({
    page
  }) => {
    await loginAdmin(page);
    await page.goto("/pku-vue/#/admin/appointments/BD-DEMO-04");

    const rows = page.locator(".admin-appointment-detail .info-card .info-row");
    await expect(rows.first()).toBeVisible();
    const labels = await rows.locator("span").allTextContents();
    const dateIndex = labels.indexOf("期望日期");
    expect(dateIndex).toBeGreaterThanOrEqual(0);
    expect(labels[dateIndex + 1]).toBe("预约医生");

    const expectedDoctor = await page.evaluate(() => {
      const appointments = JSON.parse(
        localStorage.getItem("pku_vue_h6_appointments") || "[]"
      );
      return appointments.find((item) => item.id === "BD-DEMO-04")?.doctorName;
    });
    await expect(
      rows.filter({ hasText: "预约医生" }).locator("strong")
    ).toHaveText(expectedDoctor);
  });

  test("admin demand matching groups matched doctors before unmatched doctors", async ({
    page
  }) => {
    await loginAdmin(page);
    await page.goto("/pku-vue/#/admin/demands/XQ-DEMO-02");

    await page.locator(".expert-select__control").click();
    const picker = page.locator(".expert-picker-sheet");
    await expect(picker).toBeVisible();
    await expect(picker.locator(".expert-picker-section strong")).toHaveText([
      "可匹配医生",
      "不匹配医生"
    ]);
    await expect(picker.locator(".expert-picker-section").nth(1)).toContainText(
      "以下为不匹配医生，可结合实际线下沟通情况选择安排医生履约"
    );

    await picker.getByRole("option", { name: /徐超/ }).click();
    await expect(page.locator(".expert-select__control")).toContainText("徐超");
    await page.locator('.match-form input[type="date"]').fill("2099-12-31");
    await page.getByRole("button", { name: "保存匹配结果并通知机构" }).click();

    await expect(page.locator(".matched-result-admin")).toContainText("徐超");
    const saved = await page.evaluate(() => {
      const demands = JSON.parse(
        localStorage.getItem("pku_vue_h6_demands") || "[]"
      );
      return demands.find((item) => item.id === "XQ-DEMO-02");
    });
    expect(saved.status).toBe("matched");
    expect(saved.matched.doctorId).toBe("director-05");
    expect(saved.matched.doctorName).toBe("徐超");
  });

  test("client can cancel eligible demand statuses without cancelling a formal appointment", async ({
    page
  }) => {
    await loginDemoClient(page);
    await page.goto("/pku-vue/#/demands/XQ-DEMO-01");

    const pageRoot = page.locator(".demand-detail-screen");
    await pageRoot.getByRole("button", { name: "取消提需" }).click();
    const pendingSheet = page.locator('.vue-sheet[aria-label="取消提需"]');
    await expect(pendingSheet).toBeVisible();
    await pendingSheet.locator("textarea").fill("计划调整");
    await pendingSheet.getByRole("button", { name: "确认取消" }).click();
    await expect(pageRoot.locator(".status-pill")).toHaveText("已取消");
    await expect(pageRoot.getByText("提需已取消", { exact: true })).toBeVisible();
    await expect(pageRoot.getByRole("button", { name: "取消提需" })).toHaveCount(0);
    const cancelledCard = pageRoot.locator(".demand-cancelled-card");
    await expect(cancelledCard).toContainText("取消原因");
    await expect(cancelledCard).toContainText("计划调整");
    await expect(cancelledCard).toContainText("取消时间");
    await expect(cancelledCard).toContainText("取消人");

    const appointmentBefore = await page.evaluate(() => {
      const demands = JSON.parse(
        localStorage.getItem("pku_vue_h6_demands") || "[]"
      );
      const target = demands.find((item) => item.id === "XQ-DEMO-01");
      target.status = "converted";
      target.convertedAppointmentId = "BD-DEMO-03";
      localStorage.setItem("pku_vue_h6_demands", JSON.stringify(demands));
      return JSON.parse(
        localStorage.getItem("pku_vue_h6_appointments") || "[]"
      ).find((item) => item.id === "BD-DEMO-03");
    });

    await page.reload();
    await expect(pageRoot.locator(".status-pill")).toHaveText("已生成预约");
    await pageRoot.getByRole("button", { name: "取消提需" }).click();
    const convertedSheet = page.locator('.vue-sheet[aria-label="取消提需"]');
    await expect(convertedSheet).toContainText("仅取消提需，不取消正式预约");
    await convertedSheet.locator("textarea").fill("正式预约仍保留");
    await convertedSheet.getByRole("button", { name: "确认取消" }).click();
    await expect(pageRoot.locator(".status-pill")).toHaveText("已取消");
    await expect(pageRoot.getByText("查看预约")).toBeVisible();
    await expect(pageRoot.locator(".demand-cancelled-card")).toContainText(
      "正式预约仍保留"
    );

    const result = await page.evaluate(() => ({
      demand: JSON.parse(
        localStorage.getItem("pku_vue_h6_demands") || "[]"
      ).find((item) => item.id === "XQ-DEMO-01"),
      appointment: JSON.parse(
        localStorage.getItem("pku_vue_h6_appointments") || "[]"
      ).find((item) => item.id === "BD-DEMO-03")
    }));
    expect(result.demand.status).toBe("cancelled");
    expect(result.demand.convertedAppointmentId).toBe("BD-DEMO-03");
    expect(result.appointment).toEqual(appointmentBefore);

    await loginAdmin(page);
    await page.goto("/pku-vue/#/admin/demands/XQ-DEMO-01");
    await expect(page.locator(".admin-demand-detail .status-pill")).toHaveText("已取消");
    const adminCancelledCard = page.locator(".admin-demand-detail .demand-cancelled-card");
    await expect(adminCancelledCard).toContainText("取消原因");
    await expect(adminCancelledCard).toContainText("正式预约仍保留");
    await expect(adminCancelledCard).toContainText("取消时间");
    await expect(adminCancelledCard).toContainText("取消人");
    await expect(page.locator(".match-form")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "保存匹配结果并通知机构" })
    ).toHaveCount(0);
  });

  test("closed demands cannot be cancelled", async ({ page }) => {
    await loginDemoClient(page);
    await page.goto("/pku-vue/#/demands/XQ-DEMO-01");
    await page.evaluate(() => {
      const demands = JSON.parse(
        localStorage.getItem("pku_vue_h6_demands") || "[]"
      );
      const target = demands.find((item) => item.id === "XQ-DEMO-01");
      target.status = "closed";
      delete target.convertedAppointmentId;
      localStorage.setItem("pku_vue_h6_demands", JSON.stringify(demands));
    });
    await page.reload();
    const pageRoot = page.locator(".demand-detail-screen");
    await expect(pageRoot.locator(".status-pill")).toHaveText("已关闭");
    await expect(pageRoot.getByRole("button", { name: "取消提需" })).toHaveCount(0);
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

  test("legacy slot warning renders as a readable notice card", async ({ page }) => {
    const runtime = monitorRuntime(page);
    await loginAdmin(page);

    await page.evaluate(() => {
      const key = "pku_vue_h6_slots";
      const slots = JSON.parse(localStorage.getItem(key) || "{}");
      slots["elite-01"] = {
        ...(slots["elite-01"] || {}),
        "2020-01-02": 2
      };
      localStorage.setItem(key, JSON.stringify(slots));
    });
    await page.reload();

    await openAdminTab(page, "号源");
    await chooseAppSelect(page, ".admin-scope", "北京大学国际医院");
    await page.locator(".slot-doctor-chip").filter({ hasText: "梁军" }).first().click();

    const notice = page.locator(".slot-legacy-notice");
    await expect(notice).toBeVisible();
    await expect(notice).toContainText("历史号源");

    const visual = await notice.evaluate((element) => {
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      return {
        display: style.display,
        background: style.backgroundImage,
        borderWidth: style.borderTopWidth,
        radius: style.borderTopLeftRadius,
        height: box.height
      };
    });
    expect(visual.display).toBe("flex");
    expect(visual.background).not.toBe("none");
    expect(Number.parseFloat(visual.borderWidth)).toBeGreaterThan(0);
    expect(Number.parseFloat(visual.radius)).toBeGreaterThan(0);
    expect(visual.height).toBeGreaterThan(32);

    await expectCleanRuntime(runtime);
  });

  test("standard and large type modes switch and persist across reloads", async ({
    page
  }) => {
    const fontSize = (selector) =>
      page
        .locator(selector)
        .first()
        .evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
    const isLarge = () =>
      page
        .locator("html")
        .evaluate((element) => element.classList.contains("is-large-type"));

    await loginDemoClient(page);
    await page.goto("/pku-vue/#/");
    await expect(page.locator(".hero__content > p")).toBeVisible();
    const typeSwitch = page.locator(".font-scale-switch");
    await expect(typeSwitch).toBeVisible();
    await expect(page.getByRole("button", { name: "标准", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(await isLarge()).toBe(false);
    expect(await fontSize(".hero__content > p")).toBeLessThan(12);
    const standardBodySize = await fontSize(".hero__content > p");

    await page.getByRole("button", { name: "大字体", exact: true }).click();
    await expect(page.locator("html")).toHaveClass(/is-large-type/);
    await expect(page.getByRole("button", { name: "大字体", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(await fontSize(".hero__content > p")).toBeGreaterThanOrEqual(14);
    expect(await fontSize(".hero__metrics small")).toBeGreaterThanOrEqual(12.5);
    expect(await fontSize(".tabbar__item")).toBeGreaterThanOrEqual(14);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

    await page.reload();
    await expect(page.locator(".font-scale-switch")).toBeVisible();
    await expect(page.locator("html")).toHaveClass(/is-large-type/);
    await expect(page.getByRole("button", { name: "大字体", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    await page.goto("/pku-vue/#/experts");
    await expect(page.locator(".expert-card").first()).toBeVisible();
    expect(await fontSize(".expert-card__intro")).toBeGreaterThanOrEqual(12.5);
    expect(await fontSize(".expert-card__more")).toBeGreaterThanOrEqual(12);
    expect(await page.locator(".expert-card__more").first().evaluate((element) =>
      getComputedStyle(element).whiteSpace
    )).toBe("nowrap");

    await page.goto("/pku-vue/#/booking");
    await expect(page.locator(".field > input").first()).toBeVisible();
    expect(await fontSize(".field > input")).toBeGreaterThanOrEqual(16);

    await page.goto("/pku-vue/#/marketing");
    await expect(page.locator(".marketing-screen .poster-card").first()).toBeVisible();
    const posterAction = await page
      .locator(".marketing-screen .poster-card__copy button")
      .first()
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          fontSize: Number.parseFloat(style.fontSize),
          whiteSpace: style.whiteSpace,
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth
        };
      });
    expect(posterAction.fontSize).toBeGreaterThanOrEqual(12.5);
    expect(posterAction.whiteSpace).toBe("nowrap");
    expect(posterAction.scrollWidth).toBeLessThanOrEqual(posterAction.clientWidth + 1);

    await loginAdmin(page);
    expect(await fontSize(".admin-tabs button")).toBeGreaterThanOrEqual(12.5);
    expect(await fontSize(".admin-stat small")).toBeGreaterThanOrEqual(12.5);

    await page.goto("/pku-vue/#/");
    await page.getByRole("button", { name: "标准", exact: true }).click();
    await expect(page.locator("html")).not.toHaveClass(/is-large-type/);
    expect(await fontSize(".hero__content > p")).toBeCloseTo(standardBodySize, 1);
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

  test("poster upload compresses large images below 2MB", async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/pku-vue/#/admin/marketing");
    await page
      .getByRole("button", { name: "上传官方海报" })
      .first()
      .click();

    const sourceDataUrl = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 1500;
      canvas.height = 2000;
      const context = canvas.getContext("2d");
      const pixels = context.createImageData(canvas.width, canvas.height);
      for (let index = 0; index < pixels.data.length; index += 4) {
        pixels.data[index] = Math.random() * 256;
        pixels.data[index + 1] = Math.random() * 256;
        pixels.data[index + 2] = Math.random() * 256;
        pixels.data[index + 3] = 255;
      }
      context.putImageData(pixels, 0, 0);
      return canvas.toDataURL("image/jpeg", 1);
    });
    const sourceBuffer = Buffer.from(sourceDataUrl.split(",")[1], "base64");
    expect(sourceBuffer.byteLength).toBeGreaterThan(2 * 1024 * 1024);

    await page.locator('.poster-upload-zone input[type="file"]').setInputFiles({
      name: "poster-large.jpg",
      mimeType: "image/jpeg",
      buffer: sourceBuffer
    });
    const uploadedImage = page.locator(".poster-upload-zone > img");
    await expect(uploadedImage).toBeVisible({ timeout: 30_000 });

    const compressedBytes = await uploadedImage.evaluate((image) => {
      const base64 = String(image.getAttribute("src") || "").split(",")[1] || "";
      return Math.floor((base64.length * 3) / 4);
    });
    expect(compressedBytes).toBeGreaterThan(0);
    expect(compressedBytes).toBeLessThanOrEqual(2 * 1024 * 1024);

    await page
      .getByPlaceholder("如：名医入企 · 健康讲座")
      .fill("大图压缩测试");
    await page.getByRole("button", { name: "保存海报" }).click();
    await expect(page.locator(".poster-upload-zone")).toHaveCount(0);

    const savedBytes = await page.evaluate(() => {
      const posters = JSON.parse(
        window.localStorage.getItem("pku_vue_h6_marketing_posters") || "[]"
      );
      const poster = posters.find((item) => item.title === "大图压缩测试");
      const base64 = String(poster?.image || "").split(",")[1] || "";
      return Math.floor((base64.length * 3) / 4);
    });
    expect(savedBytes).toBeGreaterThan(0);
    expect(savedBytes).toBeLessThanOrEqual(2 * 1024 * 1024);
  });

  test("admin session wins startup when both client and admin sessions exist", async ({
    page
  }) => {
    await loginDemoClient(page);
    await loginAdmin(page);

    const stored = await page.evaluate(() => ({
      client: JSON.parse(
        window.localStorage.getItem("pku_vue_h6_session") || "null"
      ),
      admin: JSON.parse(
        window.localStorage.getItem("pku_vue_h6_admin_session") || "null"
      ),
      portal: JSON.parse(
        window.localStorage.getItem("pku_vue_h6_last_portal") || "null"
      )
    }));
    expect(stored.client?.phone).toBe("13800000001");
    expect(stored.admin?.username).toBe("admin");
    expect(stored.portal).toBe("admin");

    const reopened = await page.context().newPage();
    await reopened.goto("/pku-vue/#/");
    await expect(reopened).toHaveURL(/\/admin\/appointments/);
    await expect(reopened.locator(".admin-page-head h1")).toHaveText("预约管理");

    await reopened
      .locator(".admin-topbar__actions button[aria-label='返回客户端']")
      .click();
    await expect(reopened).toHaveURL(/\/pku-vue\/#\/$/);
    await reopened.reload();
    await expect(reopened.locator(".hero h1")).toContainText("把医学专家");
    await reopened.close();
  });

  test("searchable pickers open above nested sheets and stay in the viewport", async ({
    page
  }) => {
    const runtime = monitorRuntime(page);
    await loginAdmin(page);

    await page.goto("/pku-vue/#/admin/institutions");
    await expect(page.locator(".admin-page-head h1")).toHaveText("机构账号");
    await page.getByRole("button", { name: /开通机构/ }).click();
    await page.locator(".org-picker__control").click();

    const orgSheet = page.locator(".org-picker-sheet");
    await expect(orgSheet).toBeVisible();
    await page.waitForTimeout(400);
    const orgBox = await orgSheet.boundingBox();
    expect(orgBox).not.toBeNull();
    expect(orgBox.y + orgBox.height).toBeLessThanOrEqual(845);
    await orgSheet.locator('input[type="search"]').fill("平安");
    await expect(orgSheet.locator('[role="option"]')).toHaveCount(1);
    await orgSheet.locator('[role="option"]').click();
    await expect(orgSheet).toHaveCount(0);
    await expect(page.locator(".org-picker__value")).toContainText("中国平安");

    await page.goto("/pku-vue/#/admin/themes");
    await chooseAppSelect(page, ".admin-scope", "北京大学国际医院");
    await page.locator(".admin-theme-card").first().click();
    await expect(page.locator(".theme-editor-sheet")).toBeVisible();
    await page
      .locator(".theme-editor-sheet .sheet__body")
      .evaluate((element) => {
        element.scrollTop = element.scrollHeight;
      });
    await page.locator(".theme-topic-edit .expert-select__control").first().click();

    const expertSheet = page.locator(".expert-picker-sheet");
    await expect(expertSheet).toBeVisible();
    await page.waitForTimeout(400);
    const expertBox = await expertSheet.boundingBox();
    expect(expertBox).not.toBeNull();
    expect(expertBox.y + expertBox.height).toBeLessThanOrEqual(845);
    await expertSheet.locator('input[type="search"]').fill("梁");
    await expect(expertSheet.locator('[role="option"]')).toHaveCount(1);
    await expect(expertSheet.locator('[role="option"]')).toContainText("梁军");

    await expectCleanRuntime(runtime);
  });

  test("readonly group viewer can inspect every admin area but cannot write", async ({
    page
  }) => {
    const runtime = monitorRuntime(page);
    await loginViewer(page);

    await expect(page.locator(".admin-readonly-banner")).toContainText(
      "不能新增、编辑、保存或停用"
    );
    await expect(page.getByRole("tab", { name: "医院账号" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "机构账号" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "操作日志" })).toBeVisible();
    await expect(page.getByRole("button", { name: /新增专家/ })).toHaveCount(0);

    await openAdminTab(page, "专家");
    await chooseAppSelect(page, ".admin-scope", "北京大学国际医院");
    await page.locator(".doctor-admin-card").first().click();
    await expect(page.locator(".doctor-editor-sheet .readonly-note")).toContainText(
      "只读查看"
    );
    await expect(page.getByRole("button", { name: "保存专家" })).toHaveCount(0);
    await page.locator(".doctor-editor-sheet button[aria-label='关闭']").click();

    await openAdminTab(page, "号源");
    await chooseAppSelect(page, ".admin-scope", "北京大学国际医院");
    await expect(page.locator(".slot-calendar")).toBeVisible();
    await expect(page.locator(".slot-batch-card")).toHaveCount(0);
    await expect(page.locator(".slot-savebar")).toHaveCount(0);
    await expect(page.locator(".slot-cell:not(.is-blank)").first()).toBeDisabled();

    await openAdminTab(page, "医院账号");
    await expect(page.getByRole("button", { name: /新增超管/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /新增查看员/ })).toHaveCount(0);

    await openAdminTab(page, "机构账号");
    await expect(page.getByRole("button", { name: /开通机构/ })).toHaveCount(0);

    await expectCleanRuntime(runtime);
  });

  test("expert coverage keeps nationwide exclusive from province selection", async ({
    page
  }) => {
    const runtime = monitorRuntime(page);
    await loginAdmin(page);
    await openAdminTab(page, "专家");
    await chooseAppSelect(page, ".admin-scope", "北京大学国际医院");
    await page.locator(".doctor-admin-card").first().click();

    const sheet = page.locator(".doctor-editor-sheet");
    const national = sheet.locator(".coverage-national").first();
    const province = sheet.locator(".doctor-coverage-picker .app-select__control").first();
    await expect(sheet).toBeVisible();
    await expect(national).toHaveClass(/is-active/);
    await expect(province).toBeDisabled();

    await national.click();
    await expect(national).not.toHaveClass(/is-active/);
    await expect(province).toBeEnabled();

    await national.click();
    await expect(national).toHaveClass(/is-active/);
    await expect(province).toBeDisabled();
    await sheet.locator("button[aria-label='关闭']").click();

    await expectCleanRuntime(runtime);
  });

  test("expert editor accepts free numeric lead and cancellation days", async ({
    page
  }) => {
    const runtime = monitorRuntime(page);
    await loginAdmin(page);
    await openAdminTab(page, "专家");
    await chooseAppSelect(page, ".admin-scope", "北京大学国际医院");
    await page.locator(".doctor-admin-card").first().click();

    const sheet = page.locator(".doctor-editor-sheet");
    const leadInput = sheet.locator(".expert-policy-fields input").nth(0);
    const cancelInput = sheet.locator(".expert-policy-fields input").nth(1);
    await expect(leadInput).toHaveAttribute("type", "number");
    await expect(cancelInput).toHaveAttribute("type", "number");

    const currentLead = Number(await leadInput.inputValue());
    const currentCancel = Number(await cancelInput.inputValue());
    expect(currentLead).toBeGreaterThan(0);
    expect(currentCancel).toBeGreaterThan(0);
    expect(currentCancel).toBeLessThanOrEqual(currentLead);

    await cancelInput.fill(String(currentLead + 1));
    await sheet.getByRole("button", { name: "保存专家" }).click();
    await expect(page.locator(".app-toast").last()).toContainText(
      "取消提前期不能大于预约提前期"
    );

    const nextLead = currentLead + 5;
    await leadInput.fill(String(nextLead));
    await cancelInput.fill(String(nextLead));
    await sheet.getByRole("button", { name: "保存专家" }).click();
    await expect(page.locator(".app-toast").last()).toContainText("专家资料已更新");
    await expect(page.locator(".doctor-admin-card").first()).toContainText(
      `取消提前 ${nextLead} 天`
    );

    await expectCleanRuntime(runtime);
  });
});
