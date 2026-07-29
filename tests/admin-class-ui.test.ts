import { expect, it } from "vitest";
import {
  adminRequestErrorMessage,
  allAdminChangesSavedMessage,
  formatAdminSaveTime,
  lastAdminSaveMessage,
  reloadAfterAdminClassMutation,
  shouldWarnBeforeAdminUnload,
  shouldShowAdminDashboardLoading,
} from "../src/features/admin/AdminRentalDashboard";
import { classContentAdminActions } from "../src/features/admin/ClassContentManager";
import { classContentSaveSections } from "../src/features/admin/ClassContentManager";
import { rentalCalendarSaveSection } from "../src/features/admin/RentalCalendar";

it("keeps the required admin content actions", () => {
  expect(classContentAdminActions).toEqual([
    "addSchedule",
    "saveSchedule",
    "deleteSchedule",
    "addDefinition",
    "saveDefinition",
    "deleteDefinition",
  ]);
});

it("registers independently saveable class-content sections", () => {
  expect(classContentSaveSections).toEqual(["classSchedule", "classDefinitions"]);
});

it("uses the time-slot section for rental availability drafts", () => {
  expect(rentalCalendarSaveSection).toBe("timeSlots");
});

it("summarizes a successful global save", () => {
  expect(allAdminChangesSavedMessage(["timeSlots", "classDefinitions"]))
    .toBe("2개 섹션의 변경사항을 저장했습니다.");
});

it("warns only when an admin section has unsaved changes", () => {
  expect(shouldWarnBeforeAdminUnload(true)).toBe(true);
  expect(shouldWarnBeforeAdminUnload(false)).toBe(false);
});

it("formats an admin save time in Seoul time", () => {
  expect(formatAdminSaveTime(new Date("2026-07-28T01:24:00Z"))).toBe("10:24");
});

it("labels the latest successful save", () => {
  expect(lastAdminSaveMessage(new Date("2026-07-28T01:24:00Z")))
    .toBe("마지막 저장: 10:24");
});

it("keeps class editing mounted during reloads after the initial dashboard load", () => {
  expect(shouldShowAdminDashboardLoading(true, false)).toBe(true);
  expect(shouldShowAdminDashboardLoading(true, true)).toBe(false);
});

it("reports a failed reload after a successful class mutation", async () => {
  const reloadFailure = new Error("관리자 데이터를 저장하지 못했습니다.");

  await expect(reloadAfterAdminClassMutation(
    async () => undefined,
    async () => { throw reloadFailure; },
  )).rejects.toBe(reloadFailure);
});

it("keeps a safe API error message instead of replacing it with a generic save error", () => {
  expect(adminRequestErrorMessage({ error: "AI 분석 한도에 도달했습니다. 잠시 후 다시 시도해 주세요." }))
    .toBe("AI 분석 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.");
  expect(adminRequestErrorMessage({})).toBe("관리자 데이터를 저장하지 못했습니다.");
});
