import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const path = "docs/operations/d1-backup-and-restore.md";

it("documents a low-cost D1 export and Time Travel recovery runbook", () => {
  expect(existsSync(path)).toBe(true);
  if (!existsSync(path)) return;
  const document = readFileSync(path, "utf8");

  expect(document).toContain("무료 플랜은 최근 7일");
  expect(document).toContain("npx wrangler d1 export ap-yoga-space --remote --output");
  expect(document).toContain("npx wrangler d1 time-travel info ap-yoga-space --timestamp");
  expect(document).toContain("npx wrangler d1 time-travel restore ap-yoga-space --bookmark");
  expect(document).toContain("복구는 현재 원격 데이터베이스를 덮어씁니다");
});

it("includes verification and rollback steps after a restore", () => {
  const document = existsSync(path) ? readFileSync(path, "utf8") : "";

  expect(document).toContain("관리자 로그인");
  expect(document).toContain("대관 신청 목록");
  expect(document).toContain("수업 시간표");
  expect(document).toContain("/api/classes/content");
  expect(document).toContain("복구 직전 bookmark");
});
