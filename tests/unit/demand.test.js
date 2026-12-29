import { describe, expect, it } from "vitest";
import { demandStatusMeta } from "@/utils/demand";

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
