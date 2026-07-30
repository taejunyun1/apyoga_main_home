import { describe, expect, it } from "vitest";
import {
  adminViewFromHash,
  adminViewHash,
  adminViews,
} from "../src/features/admin/AdminNavigation";

describe("admin menu navigation", () => {
  it("defines the five approved operation views", () => {
    expect(adminViews.map((item) => [item.id, item.label])).toEqual([
      ["overview", "홈"],
      ["bookings", "대관 신청"],
      ["rental-calendar", "대관 일정"],
      ["classes", "수업 관리"],
      ["settings", "설정·기록"],
    ]);
  });

  it("reads supported URL hashes and falls back to overview", () => {
    expect(adminViewFromHash("#bookings")).toBe("bookings");
    expect(adminViewFromHash("#rental-calendar")).toBe("rental-calendar");
    expect(adminViewFromHash("#unknown")).toBe("overview");
    expect(adminViewFromHash("")).toBe("overview");
  });

  it("creates stable hashes for menu links", () => {
    expect(adminViewHash("overview")).toBe("#overview");
    expect(adminViewHash("settings")).toBe("#settings");
  });
});
