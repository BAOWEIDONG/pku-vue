import { describe, expect, it } from "vitest";
import { demandCancelledByText, demandStatusMeta } from "@/utils/demand";

describe("demand status priority", () => {
  it("shows cancelled after a converted demand is cancelled by the client", () => {
    expect(
      demandStatusMeta({
        status: "cancelled",
        convertedAppointmentId: "BD-1"
      }).label
    ).toBe("已取消");
  });

  it("shows converted when the demand has generated an appointment", () => {
    expect(
      demandStatusMeta({
        status: "matched",
        convertedAppointmentId: "BD-1"
      }).label
    ).toBe("已生成预约");
  });

  it("keeps an administrator-closed converted demand closed", () => {
    expect(
      demandStatusMeta({
        status: "closed",
        convertedAppointmentId: "BD-1"
      }).label
    ).toBe("已关闭");
  });
});

describe("demand cancellation display", () => {
  it("formats the client cancellation account for readback", () => {
    expect(
      demandCancelledByText({
        cancelledBy: { name: "王经理", phone: "13800000001" }
      })
    ).toBe("王经理 · 13800000001");
  });

  it("supports legacy cancellation records with a text operator", () => {
    expect(demandCancelledByText({ cancelledBy: " 机构用户 " })).toBe("机构用户");
    expect(demandCancelledByText({})).toBe("");
  });
});
