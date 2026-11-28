import { describe, expect, it } from "vitest";
import { camelize, listOf, pageOf, totalOf, unwrap } from "@/services/mappers";

describe("backend payload mappers", () => {
  it("accepts snake_case fields from MyBatis style DTOs", () => {
    expect(
      camelize({
        hospital_id: "pkuih",
        contact_phone: "010-69007777",
        coverage_cities: ["北京"],
        plan: { plan_updated_at: "2026-11-28T10:00:00+08:00" }
      })
    ).toEqual({
      hospitalId: "pkuih",
      contactPhone: "010-69007777",
      coverageCities: ["北京"],
      plan: { planUpdatedAt: "2026-11-28T10:00:00+08:00" }
    });
  });

  it("unwraps the standard response envelope only when it is a real envelope", () => {
    expect(unwrap({ code: 0, message: "ok", data: { id: "BD-1" } })).toEqual({
      id: "BD-1"
    });
    expect(unwrap({ id: "BD-1", data: { note: "plan" } })).toEqual({
      id: "BD-1",
      data: { note: "plan" }
    });
  });

  it("reads page wrappers used by Spring Data and MyBatis-Plus", () => {
    expect(listOf({ items: [{ id: 1 }] })).toHaveLength(1);
    expect(listOf({ records: [{ id: 2 }], total: 9 })).toHaveLength(1);
    expect(totalOf({ records: [{ id: 2 }], total: 9 })).toBe(9);
    expect(pageOf({ code: 0, data: { content: [{ id: 3 }], totalElements: 12 } })).toEqual({
      items: [{ id: 3 }],
      total: 12
    });
  });

  it("returns an empty list for unexpected payloads", () => {
    expect(listOf(null)).toEqual([]);
    expect(listOf("error")).toEqual([]);
  });
});
