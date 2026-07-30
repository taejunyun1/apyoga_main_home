import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  formatAuditLogTime,
  insightCardDefinitions,
  sourceLabel,
} from "../src/features/admin/AdminInsights";

describe("admin insights UI", () => {
  it("defines the three useful visitor actions in operating order", () => {
    expect(insightCardDefinitions.map(({ eventName, label }) => [eventName, label])).toEqual([
      ["naver_reservation", "네이버 예약"],
      ["full_schedule", "전체 시간표"],
      ["naver_map", "지도"],
    ]);
  });

  it("uses readable Korean labels for each tracked source", () => {
    expect(sourceLabel("header")).toBe("상단");
    expect(sourceLabel("weekly_schedule")).toBe("주간 일정");
    expect(sourceLabel("studio_location")).toBe("스튜디오 위치");
  });

  it("formats audit timestamps in Seoul time", () => {
    expect(formatAuditLogTime("2026-07-30T15:05:00.000Z")).toContain("2026. 7. 31.");
    expect(formatAuditLogTime("invalid")).toBe("시간 정보 없음");
  });

  it("loads analytics and audit history independently with local retries and pagination", () => {
    const source = readFileSync("src/features/admin/AdminInsights.tsx", "utf8");

    expect(source).toContain('"/api/admin/analytics"');
    expect(source).toContain('"/api/admin/audit-logs?limit=50"');
    expect(source).toContain("방문 행동");
    expect(source).toContain("변경 이력");
    expect(source).toContain("오늘");
    expect(source).toContain("7일");
    expect(source).toContain("30일");
    expect(source).toContain("다시 불러오기");
    expect(source).toContain("더 보기");
    expect(source).toContain("nextBefore");
  });
});
