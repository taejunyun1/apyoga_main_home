import { describe, expect, it } from "vitest";
import { handleAdminClassesRequest } from "../src/worker/routes/admin-classes";

const baseEnv = { ADMIN_USERNAME: "admin", ADMIN_PASSWORD: "", RESEND_API_KEY: "", TURNSTILE_SECRET_KEY: "", PUBLIC_TURNSTILE_SITE_KEY: "", ADMIN_NOTIFICATION_EMAIL: "", EMAIL_FROM: "", SITE_URL: "", ASSETS: {} as Fetcher };

function dbWith(session = false) {
  const queries: string[] = [];
  return {
    queries,
    db: {
      prepare(query: string) {
        queries.push(query);
        return { bind: (...values: unknown[]) => ({
          first: async () => query.includes("FROM admin_sessions") ? (session ? { id: values[0] } : null) : null,
          all: async () => ({ results: [] }),
          run: async () => ({ success: true, meta: { changes: 1 } }),
        }) } as unknown as D1PreparedStatement;
      },
    } as D1Database,
  };
}

describe("admin class content API", () => {
  it("rejects unauthenticated schedule changes", async () => {
    const fixture = dbWith();
    const response = await handleAdminClassesRequest(new Request("https://example.test/api/admin/classes/schedule", { method: "POST" }), { ...baseEnv, DB: fixture.db });
    expect(response?.status).toBe(401);
  });

  it("writes an audit event after an admin creates a class definition", async () => {
    const fixture = dbWith(true);
    const response = await handleAdminClassesRequest(new Request("https://example.test/api/admin/classes/definitions", {
      method: "POST", headers: { Cookie: "ap_space_admin=opaque", "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Hatha", summary: "Steady practice", displayOrder: 1, isActive: true }),
    }), { ...baseEnv, DB: fixture.db });

    expect(response?.status).toBe(201);
    expect(fixture.queries.find((query) => query.includes("INSERT INTO audit_logs"))).toBeTruthy();
  });

  it("rejects an invalid schedule time on update", async () => {
    const fixture = dbWith(true);
    const response = await handleAdminClassesRequest(new Request("https://example.test/api/admin/classes/schedule", {
      method: "PATCH", headers: { Cookie: "ap_space_admin=opaque", "Content-Type": "application/json" },
      body: JSON.stringify({ id: "tuesday-morning", title: "Morning practice", startTime: "25:00" }),
    }), { ...baseEnv, DB: fixture.db });
    expect(response?.status).toBe(400);
  });

  it("allows updating a schedule title without changing its time", async () => {
    const fixture = dbWith(true);
    const response = await handleAdminClassesRequest(new Request("https://example.test/api/admin/classes/schedule", {
      method: "PATCH", headers: { Cookie: "ap_space_admin=opaque", "Content-Type": "application/json" },
      body: JSON.stringify({ id: "tuesday-morning", title: "Early practice" }),
    }), { ...baseEnv, DB: fixture.db });
    expect(response?.status).toBe(200);
  });
});
