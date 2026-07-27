import { expect, it } from "vitest";
import { scheduleImageImportActions } from "../src/features/admin/ScheduleImageImport";

it("keeps analysis, edit, delete, add, and explicit apply actions", () => {
  expect(scheduleImageImportActions).toEqual([
    "analyze",
    "editDraft",
    "deleteDraft",
    "addDraft",
    "applyAll",
  ]);
});
