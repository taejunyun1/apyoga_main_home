import { describe, expect, it } from "vitest";
import { handleApiRequest } from "../src/worker/router";

function recordingDb(calls: Array<{ query: string; values: unknown[] }>): D1Database {
  return {
    prepare(query: string) {
      return {
        bind(...values: unknown[]) {
          calls.push({ query, values });
          return {
            run: async () => ({ success: true, meta: { changes: 1 } }),
          };
        },
      } as unknown as D1PreparedStatement;
    },
  } as unknown as D1Database;
}

describe("public interaction analytics API", () => {
  it("stores an approved anonymous click and returns 204", async () => {
    const calls: Array<{ query: string; values: unknown[] }> = [];
    const response = await handleApiRequest(new Request("https://example.test/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventName: "naver_reservation", eventSource: "header" }),
    }), recordingDb(calls));

    expect(response?.status).toBe(204);
    expect(calls.some(({ query }) => query.includes("INSERT INTO interaction_events"))).toBe(true);
  });

  it.each([
    { eventName: "full_schedule", eventSource: "header" },
    { eventName: "naver_map", eventSource: "studio_location", visitorId: "do-not-store" },
    { eventName: "naver_map" },
  ])("rejects invalid or identifying click payloads", async (body) => {
    const calls: Array<{ query: string; values: unknown[] }> = [];
    const response = await handleApiRequest(new Request("https://example.test/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }), recordingDb(calls));

    expect(response?.status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it("rejects an oversized request before parsing it", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventName: "naver_map", eventSource: "studio_location", padding: "x".repeat(600) }),
    }), recordingDb([]));

    expect(response?.status).toBe(400);
  });

  it("returns 400 for malformed JSON", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    }), recordingDb([]));

    expect(response?.status).toBe(400);
  });
});
