import { expect, it } from "vitest";
import {
  canApplyScheduleImportDraft,
  scheduleImageImportActions,
} from "../src/features/admin/ScheduleImageImport";

it("keeps analysis, edit, delete, add, and explicit apply actions", () => {
  expect(scheduleImageImportActions).toEqual([
    "analyze",
    "editDraft",
    "deleteDraft",
    "addDraft",
    "applyAll",
  ]);
});

it("blocks applying more than 50 draft items with a Korean user-facing error", () => {
  expect(canApplyScheduleImportDraft(Array.from({ length: 51 }, () => ({
    weekday: 0,
    startTime: "09:00",
    title: "요가",
    displayOrder: 1,
  })))).toEqual({
    canApply: false,
    error: "시간표는 최대 50개 항목만 적용할 수 있습니다.",
  });
});
