import { describe, expect, it } from "vitest";
import { trackInteraction } from "../src/features/public/interaction-tracking";

describe("public interaction tracking", () => {
  it("sends a small keepalive request without visitor identifiers", async () => {
    let captured: { input?: RequestInfo | URL; init?: RequestInit } = {};
    trackInteraction("full_schedule", "weekly_schedule", async (input, init) => {
      captured = { input, init };
      return new Response(null, { status: 204 });
    });
    await Promise.resolve();

    expect(captured.input).toBe("/api/analytics/events");
    expect(captured.init).toMatchObject({
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
    });
    expect(JSON.parse(String(captured.init?.body))).toEqual({
      eventName: "full_schedule",
      eventSource: "weekly_schedule",
    });
  });

  it("swallows network failures so the original click can continue", async () => {
    expect(() => trackInteraction("naver_map", "studio_location", async () => {
      throw new Error("offline");
    })).not.toThrow();

    await Promise.resolve();
  });
});
