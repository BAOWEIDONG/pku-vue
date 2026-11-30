import { describe, expect, it } from "vitest";
import {
  addExclusiveCoverage,
  cityName,
  coverageMatches,
  expertCoversCity,
  isNationwideCoverage,
  normalizeExclusiveCoverage,
  normalizeCoverageCities,
  provinceName,
  supportsService
} from "@/utils/coverage";

describe("coverage matching", () => {
  it("matches nationwide and out-of-Beijing coverage", () => {
    expect(coverageMatches("全国", "浙江省", "杭州市")).toBe(true);
    expect(coverageMatches("北京/京外", "浙江省", "杭州市")).toBe(true);
    expect(coverageMatches("北京/京外", "北京市", "北京市")).toBe(true);
  });

  it("keeps province-specific coverage scoped", () => {
    expect(coverageMatches("山东省内", "山东省", "淄博市")).toBe(true);
    expect(coverageMatches("山东省内", "江苏省", "南京市")).toBe(false);
    expect(coverageMatches("山东省", "山东省", "青岛市")).toBe(true);
    expect(coverageMatches("山东省（全省）", "山东省", "济南市")).toBe(true);
    expect(coverageMatches("山东省（全省）", "江苏省", "南京市")).toBe(false);
    expect(coverageMatches("北京市（全省）", "北京市", "北京市")).toBe(true);
    expect(coverageMatches("北京市（全省）", "天津市", "天津市")).toBe(false);
    expect(coverageMatches("广东省", "广东省", "深圳市")).toBe(true);
    expect(coverageMatches("广东省（全省）", "广东省", "珠海市")).toBe(true);
    expect(coverageMatches("广东省", "广西壮族自治区", "南宁市")).toBe(false);
    expect(coverageMatches("深圳", "广东省", "深圳市")).toBe(true);
    expect(coverageMatches("深圳", "广东省", "广州市")).toBe(false);
    expect(coverageMatches("山东省内、省外", "山西省", "太原市")).toBe(true);
    expect(coverageMatches("山东省内、省外", "山东省", "淄博市")).toBe(true);
  });

  it("matches an expert against any configured city or region", () => {
    const expert = { coverageCities: ["北京/京外", "天津"] };
    expect(expertCoversCity(expert, "河北省", "石家庄市")).toBe(true);
    expect(expertCoversCity(expert, "上海市", "上海市")).toBe(true);
  });

  it("normalizes short hospital region names for city pickers", () => {
    expect(provinceName("广东")).toBe("广东省");
    expect(cityName("深圳", "广东")).toBe("深圳市");
    expect(provinceName("北京")).toBe("北京市");
    expect(cityName("北京", "北京")).toBe("北京市");
    expect(provinceName("内蒙古")).toBe("内蒙古自治区");
  });

  it("normalizes legacy comma-separated coverage", () => {
    expect(normalizeCoverageCities("北京市、天津市, 全国")).toEqual([
      "北京市",
      "天津市",
      "全国"
    ]);
  });

  it("keeps nationwide exclusive from province and city selections", () => {
    expect(normalizeExclusiveCoverage(["全国", "北京市", "天津市"])).toEqual([
      "全国"
    ]);
    expect(addExclusiveCoverage(["全国"], "北京市")).toEqual(["北京市"]);
    expect(addExclusiveCoverage(["北京市", "天津市"], "全国")).toEqual([
      "全国"
    ]);
    expect(addExclusiveCoverage(["山东省"], "青岛市")).toEqual([
      "山东省",
      "青岛市"
    ]);
    expect(isNationwideCoverage(["全国"])).toBe(true);
    expect(isNationwideCoverage(["北京市"])).toBe(false);
  });

  it("validates service capability without changing display names", () => {
    const expert = { services: ["讲座", "1V1报告解读"] };
    expect(supportsService(expert, "讲座")).toBe(true);
    expect(supportsService(expert, "1V1报告解读")).toBe(true);
    expect(supportsService(expert, "健康咨询")).toBe(false);
  });
});
