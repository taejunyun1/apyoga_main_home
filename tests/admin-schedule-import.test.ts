import { describe, expect, it } from "vitest";
import { handleAdminClassesRequest } from "../src/worker/routes/admin-classes";

const baseEnv = {
  ADMIN_USERNAME: "admin", ADMIN_PASSWORD: "", RESEND_API_KEY: "", TURNSTILE_SECRET_KEY: "",
  OPENAI_API_KEY: "", PUBLIC_TURNSTILE_SITE_KEY: "", ADMIN_NOTIFICATION_EMAIL: "",
  EMAIL_FROM: "", SITE_URL: "", ASSETS: {} as Fetcher,
};

const mondayItem = { weekday: 0, startTime: "06:10", title: "Morning practice", displayOrder: 1 };
const tuesdayItem = { weekday: 1, startTime: "13:30", title: "Focused practice", displayOrder: 2 };

function scheduleDb(initialCount = 0) {
  const rows: unknown[] = Array.from({ length: initialCount }, () => ({}));
  const auditActions: string[] = [];
  const auditDetails: string[] = [];
  const batches: D1PreparedStatement[][] = [];
  const statements: string[] = [];
  const db = {
    prepare(query: string) {
      statements.push(query);
      const statement = {
        query,
        values: [],
        bind: (...values: unknown[]) => ({ query, values, first: async () => (
          query.includes("FROM admin_sessions") ? { id: values[0] } : null
        ) }),
      };
      return statement as unknown as D1PreparedStatement;
    },
    batch: async (batch: D1PreparedStatement[]) => {
      batches.push(batch);
      for (const statement of batch as Array<D1PreparedStatement & { query: string; values: unknown[] }>) {
        if (statement.query.startsWith("DELETE FROM class_schedule_items")) rows.length = 0;
        if (statement.query.startsWith("INSERT INTO class_schedule_items")) rows.push(statement.values);
        if (statement.query.includes("INSERT INTO audit_logs")) {
          auditActions.push(statement.values[1] as string);
          auditDetails.push(statement.values[4] as string);
        }
      }
      return batch.map(() => ({ success: true, meta: { changes: 1 } }));
    },
  } as D1Database;
  return { db, rows, auditActions, auditDetails, batches, statements };
}

function putRequest(items: unknown): Request {
  return new Request("https://example.test/api/admin/classes/schedule", {
    method: "PUT",
    headers: { Cookie: "ap_space_admin=opaque", "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  });
}

describe("admin schedule bulk replacement", () => {
  it("replaces all schedule rows and writes one audit event", async () => {
    const fixture = scheduleDb(1);
    const response = await handleAdminClassesRequest(putRequest([mondayItem, tuesdayItem]), { ...baseEnv, DB: fixture.db });

    expect(response?.status).toBe(200);
    expect(fixture.rows).toHaveLength(2);
    expect(fixture.auditActions).toEqual(["class_schedule_bulk_replaced"]);
    expect(fixture.auditDetails).toEqual([JSON.stringify({ itemCount: 2, source: "image_import" })]);
    expect(fixture.batches).toHaveLength(1);
    expect(fixture.batches[0]).toHaveLength(4);
  });

  it("does not change existing rows when an item has an invalid time", async () => {
    const fixture = scheduleDb(1);
    const response = await handleAdminClassesRequest(putRequest([{ ...mondayItem, startTime: "25:99" }]), { ...baseEnv, DB: fixture.db });

    expect(response?.status).toBe(400);
    expect(fixture.rows).toHaveLength(1);
    expect(fixture.batches).toHaveLength(0);
    expect(fixture.statements.filter((query) => !query.includes("FROM admin_sessions"))).toEqual([]);
  });

  it.each([[], Array.from({ length: 51 }, () => mondayItem)])("rejects a schedule replacement outside the 1–50 item limit", async (items) => {
    const fixture = scheduleDb(1);
    const response = await handleAdminClassesRequest(putRequest(items), { ...baseEnv, DB: fixture.db });

    expect(response?.status).toBe(400);
    expect(fixture.rows).toHaveLength(1);
    expect(fixture.batches).toHaveLength(0);
  });
});
