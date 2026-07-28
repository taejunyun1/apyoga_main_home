import { expect, it, vi } from "vitest";
import { saveDirtyAdminSections } from "../src/features/admin/admin-save-registry";

it("saves only dirty sections in the admin order", async () => {
  const savedInOrder: string[] = [];
  const timeSlots = vi.fn(async () => { savedInOrder.push("timeSlots"); });
  const schedule = vi.fn(async () => { savedInOrder.push("classSchedule"); });
  const definitions = vi.fn(async () => { savedInOrder.push("classDefinitions"); });

  await expect(saveDirtyAdminSections({
    timeSlots: { dirty: true, save: timeSlots },
    classSchedule: { dirty: false, save: schedule },
    classDefinitions: { dirty: true, save: definitions },
  })).resolves.toEqual(["timeSlots", "classDefinitions"]);

  expect(savedInOrder).toEqual(["timeSlots", "classDefinitions"]);
  expect(schedule).not.toHaveBeenCalled();
});

it("stops after a failed section", async () => {
  const failure = new Error("저장 실패");
  const later = vi.fn(async () => undefined);

  await expect(saveDirtyAdminSections({
    timeSlots: { dirty: true, save: async () => { throw failure; } },
    classSchedule: { dirty: true, save: later },
  })).rejects.toBe(failure);

  expect(later).not.toHaveBeenCalled();
});
