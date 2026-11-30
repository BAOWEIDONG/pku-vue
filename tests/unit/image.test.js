import { describe, expect, it } from "vitest";
import {
  dataUrlByteSize,
  POSTER_IMAGE_MAX_BYTES
} from "@/utils/image";

describe("image utilities", () => {
  it("measures decoded base64 payloads without counting the data URL prefix", () => {
    expect(dataUrlByteSize("data:image/jpeg;base64,aGVsbG8=")).toBe(5);
    expect(dataUrlByteSize("data:image/png;base64,8J+Riw==")).toBe(4);
  });

  it("ignores non-data URLs and malformed values", () => {
    expect(dataUrlByteSize("")).toBe(0);
    expect(dataUrlByteSize("/assets/poster.webp")).toBe(0);
    expect(dataUrlByteSize("data:image/jpeg;base64")).toBe(0);
  });

  it("keeps the poster upload limit at 2MB", () => {
    expect(POSTER_IMAGE_MAX_BYTES).toBe(2 * 1024 * 1024);
  });
});
