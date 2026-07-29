import { describe, expect, it, vi } from "vitest";

const hookHarness = vi.hoisted(() => {
  let stateCall = 0;
  let content: unknown;
  let cleanup: (() => void) | undefined;

  return {
    reset(initialContent: unknown) {
      stateCall = 0;
      content = initialContent;
      cleanup = undefined;
    },
    content: () => content,
    cleanup: () => cleanup?.(),
    useState<T>(initial: T | (() => T)) {
      if (stateCall++ === 0) {
        return [content as T, (next: T) => { content = next; }] as const;
      }
      return [typeof initial === "function" ? (initial as () => T)() : initial, () => {}] as const;
    },
    useEffect(effect: () => void | (() => void)) {
      cleanup = effect() || undefined;
    },
  };
});

vi.mock("react", () => ({
  useEffect: hookHarness.useEffect,
  useState: hookHarness.useState,
}));

import {
  createPublicClassContentRequestDedupe,
  formatScheduleItems,
  getClassDefinitionSchedule,
  loadPublicClassContent,
  staticPublicClassContent,
  usePublicClassContent,
} from "../src/features/classes/public-class-content";

describe("public class content", () => {
  it("formats time and title on separate schedule lines", () => {
    expect(formatScheduleItems([{ startTime: "06:10", title: "Morning practice" }])).toBe("06:10 Morning practice");
  });

  it("groups the matching weekly schedule beneath each class definition", () => {
    const week = [
      {
        weekday: 0,
        day: "MON",
        items: [
          { id: "mon-yin", startTime: "10:00", title: "인요가", displayOrder: 0 },
          { id: "mon-hatha", startTime: "18:30", title: "하타", displayOrder: 1 },
        ],
      },
      {
        weekday: 1,
        day: "TUE",
        items: [{ id: "tue-vinyasa", startTime: "19:00", title: "빈야사", displayOrder: 0 }],
      },
      {
        weekday: 2,
        day: "WED",
        items: [
          { id: "wed-hatha-1", startTime: "10:00", title: "하타", displayOrder: 0 },
          { id: "wed-hatha-2", startTime: "18:30", title: "하타", displayOrder: 1 },
        ],
      },
      { weekday: 3, day: "THU", items: [] },
      { weekday: 4, day: "FRI", items: [] },
      { weekday: 5, day: "SAT", items: [] },
      { weekday: 6, day: "SUN", items: [] },
    ];

    expect(getClassDefinitionSchedule(
      { id: "hatha", name: "하타 Hatha", summary: "", displayOrder: 0 },
      week,
    )).toEqual([
      { day: "월", times: ["18:30"] },
      { day: "수", times: ["10:00", "18:30"] },
    ]);
    expect(getClassDefinitionSchedule(
      { id: "yin", name: "인 Yin", summary: "", displayOrder: 1 },
      week,
    )).toEqual([{ day: "월", times: ["10:00"] }]);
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

  it("resets stale content when the public hook is disabled", () => {
    const staleContent = { ...staticPublicClassContent, definitions: [] };
    hookHarness.reset(staleContent);

    usePublicClassContent(false);

    expect(hookHarness.content()).toBe(staticPublicClassContent);
  });

  it("resets stale content when an enabled public hook cleans up", () => {
    const staleContent = { ...staticPublicClassContent, definitions: [] };
    hookHarness.reset(staleContent);

    usePublicClassContent(true);
    hookHarness.cleanup();

    expect(hookHarness.content()).toBe(staticPublicClassContent);
  });
});
