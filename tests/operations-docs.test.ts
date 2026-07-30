import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

describe("operations runbooks", () => {
  it("documents a controlled production smoke test", () => {
    const text = readFileSync("docs/operations/production-smoke-test.md", "utf8");

    for (const required of [
      "https://apyoga.co.kr",
      "홈",
      "대관 신청",
      "대관 일정",
      "수업 관리",
      "설정·기록",
      "Turnstile",
      "이메일 전달",
      "테스트 신청",
      "취소",
      "X-Content-Type-Options",
      "X-Frame-Options",
      "Content-Security-Policy",
    ]) expect(text).toContain(required);
  });

  it("documents two- and four-week marketing measurement without overstating conversion", () => {
    const text = readFileSync("docs/operations/marketing-measurement.md", "utf8");

    for (const required of [
      "2주",
      "4주",
      "naver_reservation",
      "full_schedule",
      "naver_map",
      "Search Console",
      "노출 수",
      "클릭 수",
      "평균 검색 순위",
      "상위 검색어",
      "예약 완료율이 아닙니다",
    ]) expect(text).toContain(required);
  });
});
