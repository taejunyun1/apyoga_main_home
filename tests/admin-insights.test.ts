import { describe, expect, it } from "vitest";
import { auditLogItemFromRow } from "../src/worker/routes/admin-insights";
import { handleApiRequest } from "../src/worker/router";

const envBase = {
  ADMIN_USERNAME: "admin",
  ADMIN_PASSWORD: "",
  RESEND_API_KEY: "test-key",
  EMAIL_FROM: "A.P YOGA <no-reply@example.com>",
  ADMIN_NOTIFICATION_EMAIL: "admin@example.com",
};

function insightsDb(options: { session?: boolean; auditRows?: Record<string, unknown>[] } = {}): D1Database {
  let analyticsQuery = 0;
  return {
    prepare(query: string) {
      return {
        bind(...values: unknown[]) {
          return {
            async first() {
              if (query.includes("FROM admin_sessions")) return options.session ? { id: values[0] } : null;
              return null;
            },
            async all() {
              if (query.includes("FROM audit_logs")) return { results: options.auditRows ?? [] };
              if (query.includes("FROM interaction_events")) {
                analyticsQuery += 1;
                return analyticsQuery % 2 === 1
                  ? { results: [{ event_name: "naver_map", today_count: 1, seven_day_count: 3, thirty_day_count: 7 }] }
                  : { results: [{ event_name: "naver_map", event_source: "studio_location", event_count: 7 }] };
              }
              return { results: [] };
            },
          };
        },
      } as unknown as D1PreparedStatement;
    },
  } as unknown as D1Database;
}

describe("admin insights API", () => {
  it.each(["/api/admin/analytics", "/api/admin/audit-logs"])("requires an active admin session for %s", async (path) => {
    const response = await handleApiRequest(new Request(`https://example.test${path}`), {
      ...envBase,
      DB: insightsDb(),
    } as never);

    expect(response?.status).toBe(401);
  });

  it("returns interaction totals for an active admin session", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/admin/analytics", {
      headers: { Cookie: "ap_space_admin=opaque" },
    }), { ...envBase, DB: insightsDb({ session: true }) } as never);

    expect(response?.status).toBe(200);
    await expect(response?.json()).resolves.toMatchObject({
      events: {
        naver_map: { today: 1, sevenDays: 3, thirtyDays: 7, sources: { studio_location: 7 } },
      },
    });
  });

  it("limits audit history and returns a cursor for the next page", async () => {
    const rows = Array.from({ length: 3 }, (_, index) => ({
      id: `a${index + 1}`,
      action: "booking_approve",
      entity_type: "space_booking",
      entity_id: `b${index + 1}`,
      details_json: JSON.stringify({ status: "approved", adminNote: "private note" }),
      created_at: `2026-07-30T10:0${2 - index}:00.000Z`,
    }));
    const response = await handleApiRequest(new Request("https://example.test/api/admin/audit-logs?limit=2", {
      headers: { Cookie: "ap_space_admin=opaque" },
    }), { ...envBase, DB: insightsDb({ session: true, auditRows: rows }) } as never);

    expect(response?.status).toBe(200);
    const payload = await response?.json() as { items: Array<{ summary: string }>; nextBefore?: string };
    expect(payload.items).toHaveLength(2);
    expect(payload.nextBefore).toBe("2026-07-30T10:01:00.000Z");
    expect(payload.items[0].summary).not.toContain("private note");
  });

  it("maps audit actions to concise Korean summaries without raw JSON", () => {
    expect(auditLogItemFromRow({
      id: "a1",
      action: "class_schedule_item_updated",
      entity_type: "class_schedule_item",
      entity_id: "c1",
      details_json: JSON.stringify({ weekday: 2, startTime: "10:00", title: "하타", summary: "long private text" }),
      created_at: "2026-07-30T10:00:00.000Z",
    })).toMatchObject({
      actionLabel: "수업 시간표 수정",
      summary: "수요일 · 10:00 · 하타",
    });
  });
});
