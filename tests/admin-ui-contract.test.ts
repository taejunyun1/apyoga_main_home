import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { adminRentalActions } from "../src/features/admin/AdminRentalDashboard";
import { syncSlotDraft } from "../src/features/admin/RentalCalendar";
import type { SpaceTimeSlot } from "../src/types";

it("keeps required rental operations", () => {
  expect(adminRentalActions).toEqual(["approve", "reject", "cancel", "complete", "block", "editSlot"]);
});

it("replaces an unsaved slot draft when refreshed slot data arrives", () => {
  const savedSlot: SpaceTimeSlot = {
    id: "morning",
    label: "오전",
    startTime: "10:00",
    endTime: "12:00",
    isActive: true,
    displayOrder: 1,
  };
  const staleDraft = { ...savedSlot, label: "임시 수정", endTime: "13:00" };
  const refreshedSlot = { ...savedSlot, label: "오전 대관", endTime: "12:30", isActive: false };

  expect(syncSlotDraft(staleDraft, refreshedSlot)).toEqual(refreshedSlot);
});

it("loads bookings for the selected calendar month and passes month navigation to the list", () => {
  const source = readFileSync("src/features/admin/AdminRentalDashboard.tsx", "utf8");

  expect(source).toContain("monthDateRange(selectedBookingMonth)");
  expect(source).toContain("from: bookingRange.from");
  expect(source).toContain("to: bookingRange.to");
  expect(source).toContain("selectedMonth={selectedBookingMonth}");
  expect(source).toContain("onChangeMonth={setSelectedBookingMonth}");
  expect(source).toContain("ap-yoga-rental-bookings-${selectedBookingMonth}.csv");
  expect(source).toContain("const [calendarBookings, setCalendarBookings]");
  expect(source).toContain("<RentalCalendar bookings={calendarBookings}");
});

it("keeps visit analytics and audit history separate from the core admin reload", () => {
  const source = readFileSync("src/features/admin/AdminRentalDashboard.tsx", "utf8");
  const insights = readFileSync("src/features/admin/AdminInsights.tsx", "utf8");

  expect(source).toContain("<AdminInsights />");
  expect(insights).toContain("loadAnalytics");
  expect(insights).toContain("loadAuditLogs");
  expect(source).not.toContain('request<{ events:');
});

it("groups the admin dashboard into five persistent menu panels", () => {
  const source = readFileSync("src/features/admin/AdminRentalDashboard.tsx", "utf8");

  expect(source).toContain("<AdminNavigation activeView={activeView}");
  expect(source).toContain('<AdminPanel view="overview"');
  expect(source).toContain('<AdminPanel view="bookings"');
  expect(source).toContain('<AdminPanel view="rental-calendar"');
  expect(source).toContain('<AdminPanel view="classes"');
  expect(source).toContain('<AdminPanel view="settings"');
  expect(source).toContain("<AdminInsights />");
  expect(source).toContain("<RentalBookingList");
  expect(source).toContain("<RentalCalendar");
  expect(source).toContain("<ScheduleImageImport");
  expect(source).toContain("<ClassContentManager");
  expect(source).toContain("<ReservationSettingsManager");
  expect(source).toContain("<RentalGuideManager");
  expect(source).toContain("<AdminAuditHistory />");
});

it("shows a neutral retry message when login attempts are limited", () => {
  const source = readFileSync("src/features/admin/AdminLoginPage.tsx", "utf8");

  expect(source).toContain("response.status === 429");
  expect(source).toContain("로그인 시도가 많습니다. 잠시 후 다시 시도해 주세요.");
  expect(source).not.toContain("retryAfterSeconds}초");
});
