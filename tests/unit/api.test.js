import { describe, expect, it } from "vitest";
import { buildPath, buildQuery } from "@/services/http";
import { isApiMode } from "@/config/runtime";

describe("production API helpers", () => {
  it("keeps demo mode as the safe default", () => {
    expect(isApiMode()).toBe(false);
  });

  it("escapes path parameters", () => {
    expect(
      buildPath("/appointments/:id/plan", { id: "BD/2026 001" })
    ).toBe("/appointments/BD%2F2026%20001/plan");
  });

  it("serializes filters and repeated fields", () => {
    expect(
      buildQuery({
        hospitalId: "pkuih",
        page: 2,
        services: ["讲座", "1V1报告解读"],
        empty: ""
      })
    ).toBe(
      "?hospitalId=pkuih&page=2&services=%E8%AE%B2%E5%BA%A7&services=1V1%E6%8A%A5%E5%91%8A%E8%A7%A3%E8%AF%BB"
    );
  });
});
