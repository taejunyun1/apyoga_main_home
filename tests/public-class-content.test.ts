import { describe, expect, it } from "vitest";
import {
  formatScheduleItems,
  loadPublicClassContent,
  staticPublicClassContent,
} from "../src/features/classes/public-class-content";

describe("public class content", () => {
  it("formats time and title on separate schedule lines", () => {
    expect(formatScheduleItems([{ startTime: "06:10", title: "Morning practice" }])).toBe("06:10 Morning practice");
  });

  it("uses static content when the public request fails", async () => {
    await expect(loadPublicClassContent(async () => { throw new Error("offline"); })).resolves.toEqual(staticPublicClassContent);
  });
});
