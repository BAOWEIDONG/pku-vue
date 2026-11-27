import { describe, expect, it } from "vitest";
import { monthDates, yearForMonth } from "@/utils/date";

describe("date utilities", () => {
  const reference = new Date("2026-11-27T10:00:00+08:00");

  it("maps upcoming month numbers to the correct calendar year", () => {
    expect(yearForMonth(11, reference)).toBe(2026);
    expect(yearForMonth(12, reference)).toBe(2026);
    expect(yearForMonth(1, reference)).toBe(2027);
    expect(yearForMonth(10, reference)).toBe(2027);
  });

  it("builds a complete month for an explicit year", () => {
    const january = monthDates(1, 2027);
    expect(january).toHaveLength(31);
    expect(january[0]).toBe("2027-01-01");
    expect(january.at(-1)).toBe("2027-01-31");
  });

  it("handles leap years", () => {
    expect(monthDates(2, 2028)).toHaveLength(29);
    expect(monthDates(2, 2027)).toHaveLength(28);
  });
});
