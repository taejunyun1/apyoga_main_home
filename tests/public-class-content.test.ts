import { describe, expect, it } from "vitest";
import {
  createPublicClassContentRequestDedupe,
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

  it("reuses an immediate StrictMode replay but clears the request after unmount", async () => {
    let requestCount = 0;
    const dedupe = createPublicClassContentRequestDedupe(async () => {
      requestCount += 1;
      return staticPublicClassContent;
    });

    const first = dedupe.acquire();
    dedupe.release();
    const replay = dedupe.acquire();

    await expect(Promise.all([first, replay])).resolves.toEqual([
      staticPublicClassContent,
      staticPublicClassContent,
    ]);
    expect(requestCount).toBe(1);

    dedupe.release();
    await Promise.resolve();
    await dedupe.acquire();
    expect(requestCount).toBe(2);
  });
});
