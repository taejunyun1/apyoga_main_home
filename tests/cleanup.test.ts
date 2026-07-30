import { describe, expect, it } from "vitest";
import { cleanupExpiredRecords, retentionCutoff } from "../src/worker/cleanup";

describe("retention cleanup", () => {
  it("uses a one-year cutoff", () => {
    expect(retentionCutoff(new Date("2027-07-26T03:00:00Z"))).toBe("2026-07-26T03:00:00.000Z");
  });

  it("removes expired authentication records before retained operational data", async () => {
    const queries: string[] = [];
    const db = {
      prepare(query: string) {
        return { bind: () => ({ run: async () => { queries.push(query); return { success: true, meta: { changes: 1 } }; } }) } as D1PreparedStatement;
      },
    } as unknown as D1Database;

    await cleanupExpiredRecords(db, new Date("2027-07-26T03:00:00Z"));

    expect(queries).toHaveLength(6);
    expect(queries[0]).toContain("DELETE FROM admin_sessions");
    expect(queries[0]).toContain("expires_at <= ?");
    expect(queries[1]).toContain("DELETE FROM admin_login_attempts");
    expect(queries[1]).toContain("-24 hours");
    expect(queries[2]).toContain("DELETE FROM interaction_events");
    expect(queries[2]).toContain("-180 days");
    expect(queries[3]).toContain("DELETE FROM email_deliveries");
    expect(queries[3]).toContain("datetime(?)");
    expect(queries[4]).toContain("DELETE FROM audit_logs");
    expect(queries[5]).toContain("DELETE FROM space_bookings");
  });
});
