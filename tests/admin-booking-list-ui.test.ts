import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { bookingFilterStatuses } from "../src/features/admin/RentalBookingList";

it("offers every operational booking status as a filter", () => {
  expect(bookingFilterStatuses).toEqual(["", "pending", "approved", "rejected", "cancelled", "completed"]);
});

it("renders month navigation and three-item pagination instead of manual date fields", () => {
  const source = readFileSync("src/features/admin/RentalBookingList.tsx", "utf8");

  expect(source).toContain('aria-label="이전 달"');
  expect(source).toContain('aria-label="다음 달"');
  expect(source).toContain("이전 3건");
  expect(source).toContain("다음 3건");
  expect(source).toContain("확인 필요");
  expect(source).not.toContain("시작일");
  expect(source).not.toContain("종료일");
});

it("uses action-focused booking cards with explicit information groups", () => {
  const source = readFileSync("src/features/admin/RentalBookingList.tsx", "utf8");

  expect(source).toContain("admin-booking-card__date");
  expect(source).toContain("admin-booking-card__main");
  expect(source).toContain("admin-booking-card__decision");
  expect(source).toContain("메모 및 상세 보기");
});

it("tells the administrator whether a status notice email was sent", () => {
  const source = readFileSync("src/features/admin/AdminRentalDashboard.tsx", "utf8");

  expect(source).toContain("bookingStatusUpdateNotice");
  expect(source).toContain("신청자 안내 메일을 발송했습니다.");
});
