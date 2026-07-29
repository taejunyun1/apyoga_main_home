import { describe, expect, it } from "vitest";
import {
  canShareScheduleImage,
  getScheduleExportFileName,
  isScheduleOverlayBackdropClick,
  shouldCloseScheduleOverlayForKey,
} from "../src/components/ScheduleOverlay";
import { getCurrentMonthLabel } from "../src/components/ScrollScheduleOverlay";

describe("schedule overlay interactions", () => {
  it("closes only when Escape is pressed", () => {
    expect(shouldCloseScheduleOverlayForKey("Escape")).toBe(true);
    expect(shouldCloseScheduleOverlayForKey("Enter")).toBe(false);
  });

  it("closes only when the backdrop itself is clicked", () => {
    const backdrop = {} as EventTarget;
    const child = {} as EventTarget;

    expect(isScheduleOverlayBackdropClick(backdrop, backdrop)).toBe(true);
    expect(isScheduleOverlayBackdropClick(child, backdrop)).toBe(false);
  });

  it("creates a dated PNG filename for a weekly schedule", () => {
    expect(getScheduleExportFileName(new Date(2026, 6, 28, 0, 5)))
      .toBe("ap-yoga-weekly-schedule-2026-07-28.png");
  });

  it("uses native sharing only when the device supports sharing the PNG file", () => {
    const image = {} as File;
    const supportedNavigator = {
      share: async () => undefined,
      canShare: ({ files }: ShareData) => files?.[0] === image,
    } as Pick<Navigator, "share" | "canShare">;
    const unsupportedNavigator = {
      share: async () => undefined,
      canShare: () => false,
    } as Pick<Navigator, "share" | "canShare">;

    expect(canShareScheduleImage(supportedNavigator, image)).toBe(true);
    expect(canShareScheduleImage(unsupportedNavigator, image)).toBe(false);
    expect(canShareScheduleImage(undefined, image)).toBe(false);
  });

  it("uses an English month name without a week number for the schedule title", () => {
    expect(getCurrentMonthLabel(new Date(2026, 6, 1))).toBe("JULY");
    expect(getCurrentMonthLabel(new Date(2026, 6, 8))).toBe("JULY");
    expect(getCurrentMonthLabel(new Date(2026, 6, 28))).toBe("JULY");
  });
});
