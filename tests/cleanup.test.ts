import { describe, expect, it } from "vitest";
import { cleanupExpiredRecords, retentionCutoff } from "../src/worker/cleanup";

describe("retention cleanup", () => {
  it("uses a one-year cutoff", () => {
    expect(retentionCutoff(new Date("2027-07-26T03:00:00Z"))).toBe("2026-07-26T03:00:00.000Z");
  });

  it("removes delivery and audit records before personal bookings", async () => {
    const queries: string[] = [];
    const db = {
      prepare(query: string) {
        return { bind: () => ({ run: async () => { queries.push(query); return { success: true, meta: { changes: 1 } }; } }) } as D1PreparedStatement;
      },
    } as unknown as D1Database;

    await cleanupExpiredRecords(db, new Date("2027-07-26T03:00:00Z"));

    expect(queries).toHaveLength(4);
    expect(queries[0]).toContain("DELETE FROM interaction_events");
    expect(queries[0]).toContain("-180 days");
    expect(queries[1]).toContain("DELETE FROM email_deliveries");
    expect(queries[1]).toContain("datetime(?)");
    expect(queries[2]).toContain("DELETE FROM audit_logs");
    expect(queries[3]).toContain("DELETE FROM space_bookings");
  });
});
