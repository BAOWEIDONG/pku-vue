import { describe, expect, it } from "vitest";
import {
  appointmentCancelDays,
  expertCancelDays,
  expertLeadDays,
  validateExpertDaySettings
} from "@/utils/expert";

describe("expert booking and cancellation policy", () => {
  it("uses tier defaults for legacy experts", () => {
    expect(expertLeadDays({ tier: "elite" })).toBe(30);
    expect(expertCancelDays({ tier: "elite" })).toBe(30);
    expect(expertLeadDays({ tier: "director" })).toBe(14);
    expect(expertCancelDays({ tier: "director" })).toBe(7);
  });

  it("keeps custom whole-day values and enforces tier minimums", () => {
    expect(expertLeadDays({ tier: "elite", leadDays: 45 })).toBe(45);
    expect(expertCancelDays({ tier: "director", cancelDays: 10 })).toBe(10);
    expect(expertLeadDays({ tier: "specialist", leadDays: 3 })).toBe(7);
    expect(expertCancelDays({ tier: "specialist", cancelDays: 2 })).toBe(7);
  });

  it("accepts valid day settings and rejects contradictory values", () => {
    expect(validateExpertDaySettings("elite", 45, 30)).toBe("");
    expect(validateExpertDaySettings("director", 14, 7)).toBe("");
    expect(validateExpertDaySettings("specialist", 7.5, 7)).toContain(
      "整数"
    );
    expect(validateExpertDaySettings("director", 14, 6)).toContain(
      "不得少于 7 天"
    );
    expect(validateExpertDaySettings("director", 14, 20)).toContain(
      "不能大于预约提前期"
    );
  });

  it("reads an appointment cancellation snapshot before tier defaults", () => {
    expect(
      expertCancelDays({ tier: "elite", cancelDays: 45, doctorTier: "elite" })
    ).toBe(45);
    expect(expertCancelDays({ tier: "director", cancelDays: 12 })).toBe(12);
  });

  it("resolves legacy appointments through expert config then tier default", () => {
    expect(
      appointmentCancelDays(
        { tier: "director", doctorId: "doctor-1" },
        { tier: "director", cancelDays: 10 }
      )
    ).toBe(10);
    expect(
      appointmentCancelDays({ tier: "elite", doctorId: "missing" })
    ).toBe(30);
    expect(
      appointmentCancelDays(
        { tier: "director", cancelDays: 12 },
        { tier: "director", cancelDays: 10 }
      )
    ).toBe(12);
  });
});
