import { expect, it } from "vitest";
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
