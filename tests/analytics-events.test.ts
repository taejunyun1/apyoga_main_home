import { describe, expect, it } from "vitest";
import {
  analyticsWindowStart,
  getInteractionSummary,
  parseInteractionEvent,
  recordInteractionEvent,
} from "../src/worker/analytics";

describe("interaction analytics", () => {
  it("accepts only the approved event and source combinations", () => {
    expect(parseInteractionEvent({ eventName: "naver_reservation", eventSource: "header" })).toEqual({
      eventName: "naver_reservation",
      eventSource: "header",
    });
    expect(parseInteractionEvent({ eventName: "full_schedule", eventSource: "studio_location" })).toBeNull();
    expect(parseInteractionEvent({ eventName: "unknown", eventSource: "header" })).toBeNull();
    expect(parseInteractionEvent({ eventName: "naver_map", eventSource: "studio_location", email: "person@example.com" })).toBeNull();
    expect(parseInteractionEvent(null)).toBeNull();
  });

  it("calculates rolling windows from the start of the current Seoul day", () => {
    const now = new Date("2026-07-30T15:25:00.000Z");
    expect(analyticsWindowStart(now, 1)).toBe("2026-07-30T15:00:00.000Z");
    expect(analyticsWindowStart(now, 7)).toBe("2026-07-24T15:00:00.000Z");
    expect(analyticsWindowStart(now, 30)).toBe("2026-07-01T15:00:00.000Z");
  });

  it("stores an anonymous interaction without visitor data", async () => {
    const calls: Array<{ query: string; values: unknown[] }> = [];
    const db = {
      prepare(query: string) {
        return {
          bind(...values: unknown[]) {
            calls.push({ query, values });
            return { run: async () => ({ success: true }) };
          },
        } as unknown as D1PreparedStatement;
      },
    } as unknown as D1Database;

    await recordInteractionEvent(db, { eventName: "naver_map", eventSource: "studio_location" });

    expect(calls).toHaveLength(1);
    expect(calls[0].query).toContain("INSERT INTO interaction_events");
    expect(calls[0].values.slice(1)).toEqual(["naver_map", "studio_location"]);
  });

  it("returns today, 7-day, 30-day and source totals for every event", async () => {
    let queryIndex = 0;
    const db = {
      prepare() {
        const current = queryIndex++;
        return {
          bind: (..._values: unknown[]) => ({
            all: async () => current === 0
              ? {
                  results: [
                    { event_name: "naver_reservation", today_count: 2, seven_day_count: 8, thirty_day_count: 21 },
                    { event_name: "full_schedule", today_count: 1, seven_day_count: 5, thirty_day_count: 13 },
                  ],
                }
              : {
                  results: [
                    { event_name: "naver_reservation", event_source: "header", event_count: 12 },
                    { event_name: "naver_reservation", event_source: "start_here", event_count: 9 },
                    { event_name: "full_schedule", event_source: "weekly_schedule", event_count: 13 },
                  ],
                },
          }),
        } as unknown as D1PreparedStatement;
      },
    } as unknown as D1Database;

    const summary = await getInteractionSummary(db, new Date("2026-07-30T15:25:00.000Z"));

    expect(summary.events.naver_reservation).toEqual({
      today: 2,
      sevenDays: 8,
      thirtyDays: 21,
      sources: { header: 12, start_here: 9 },
    });
    expect(summary.events.full_schedule).toEqual({
      today: 1,
      sevenDays: 5,
      thirtyDays: 13,
      sources: { weekly_schedule: 13, start_here: 0 },
    });
    expect(summary.events.naver_map).toEqual({
      today: 0,
      sevenDays: 0,
      thirtyDays: 0,
      sources: { studio_location: 0 },
    });
  });
});
