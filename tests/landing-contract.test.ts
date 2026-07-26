import { expect, it } from "vitest";
import { landingSectionIds } from "../src/content/siteContent";
import { scheduleOverlayId } from "../src/components/ScrollScheduleOverlay";

it("keeps the specified landing sections", () => {
  expect(landingSectionIds).toEqual(["schedule", "studio", "classes", "rental"]);
});

it("gives the schedule overlay the destination used by its schedule link", () => {
  expect(scheduleOverlayId).toBe("schedule");
});
