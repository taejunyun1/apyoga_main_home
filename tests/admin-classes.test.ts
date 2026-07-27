import { describe, expect, it } from "vitest";
import { handleAdminClassesRequest } from "../src/worker/routes/admin-classes";

const baseEnv = { ADMIN_USERNAME: "admin", ADMIN_PASSWORD: "", RESEND_API_KEY: "", TURNSTILE_SECRET_KEY: "", PUBLIC_TURNSTILE_SITE_KEY: "", ADMIN_NOTIFICATION_EMAIL: "", EMAIL_FROM: "", SITE_URL: "", ASSETS: {} as Fetcher };

function dbWith(session = false, targetExists = true) {
  const queries: string[] = [];
  const batches: D1PreparedStatement[][] = [];
  const bindings: unknown[][] = [];
  const executedAuditActions: string[] = [];
  return {
    queries,
    batches,
    bindings,
    db: {
      prepare(query: string) {
        queries.push(query);
        return { bind: (...values: unknown[]) => {
          bindings.push(values);
          return {
            query,
            values,
            first: async () => query.includes("FROM admin_sessions") ? (session ? { id: values[0] } : null) : null,
            all: async () => ({ results: [] }),
            run: async () => ({ success: true, meta: { changes: 1 } }),
          };
        } } as unknown as D1PreparedStatement;
      },
      batch: async (statements: D1PreparedStatement[]) => {
        batches.push(statements);
        for (const statement of statements as Array<D1PreparedStatement & { query: string; values: unknown[] }>) {
          if (statement.query.includes("INSERT INTO audit_logs") && (targetExists || !statement.query.includes("WHERE EXISTS"))) {
            executedAuditActions.push(statement.values[1] as string);
          }
        }
        return statements.map((statement) => ({
          success: true,
          meta: { changes: ((statement as unknown as { query: string }).query.match(/^(UPDATE|DELETE)/) ? Number(targetExists) : 1) },
        }));
      },
    } as D1Database,
    executedAuditActions,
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
    expect(fixture.batches).toHaveLength(1);
    expect(fixture.batches[0]).toHaveLength(2);
  });

  it("creates schedules without a start time as null", async () => {
    const fixture = dbWith(true);
    const response = await handleAdminClassesRequest(new Request("https://example.test/api/admin/classes/schedule", {
      method: "POST", headers: { Cookie: "ap_space_admin=opaque", "Content-Type": "application/json" },
      body: JSON.stringify({ weekday: 0, title: "Quiet practice" }),
    }), { ...baseEnv, DB: fixture.db });

    expect(response?.status).toBe(201);
    expect(fixture.bindings.find((values) => values.includes("Quiet practice"))).toContain(null);
  });

  it.each([
    { displayOrder: "1" },
    { isActive: null },
  ])("rejects invalid POST class content field %o", async (invalidField) => {
    const fixture = dbWith(true);
    const response = await handleAdminClassesRequest(new Request("https://example.test/api/admin/classes/definitions", {
      method: "POST", headers: { Cookie: "ap_space_admin=opaque", "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Hatha", summary: "Steady practice", ...invalidField }),
    }), { ...baseEnv, DB: fixture.db });

    expect(response?.status).toBe(400);
  });

  it("ignores a caller supplied id and audits only persisted schedule fields", async () => {
    const fixture = dbWith(true);
    const response = await handleAdminClassesRequest(new Request("https://example.test/api/admin/classes/schedule", {
      method: "POST", headers: { Cookie: "ap_space_admin=opaque", "Content-Type": "application/json" },
      body: JSON.stringify({ id: "caller-id", weekday: 1, startTime: "06:10", title: "Morning practice", secret: "never audit" }),
    }), { ...baseEnv, DB: fixture.db });

    const body = await response?.json() as { id: string };
    expect(body.id).not.toBe("caller-id");
    const auditValues = fixture.bindings.find((values) => values.includes("class_schedule_item_created"));
    expect(auditValues?.at(-1)).toBe(JSON.stringify({ weekday: 1, startTime: "06:10", title: "Morning practice", displayOrder: 0, isActive: true }));
  });

  it("batches every definition deletion with its audit insert", async () => {
    const fixture = dbWith(true);
    const response = await handleAdminClassesRequest(new Request("https://example.test/api/admin/classes/definitions", {
      method: "DELETE", headers: { Cookie: "ap_space_admin=opaque", "Content-Type": "application/json" }, body: JSON.stringify({ id: "hatha" }),
    }), { ...baseEnv, DB: fixture.db });

    expect(response?.status).toBe(204);
    expect(fixture.batches).toHaveLength(1);
    expect(fixture.batches[0]).toHaveLength(2);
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

  it.each([
    ["schedule", "PATCH", { id: "missing", title: "Early practice" }, "class_schedule_item_updated"],
    ["schedule", "DELETE", { id: "missing" }, "class_schedule_item_deleted"],
    ["definitions", "PATCH", { id: "missing", name: "Vinyasa" }, "class_definition_updated"],
    ["definitions", "DELETE", { id: "missing" }, "class_definition_deleted"],
  ])("returns 404 and writes no audit event when %s %s target is absent", async (kind, method, body, action) => {
    const fixture = dbWith(true, false);
    const response = await handleAdminClassesRequest(new Request(`https://example.test/api/admin/classes/${kind}`, {
      method,
      headers: { Cookie: "ap_space_admin=opaque", "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }), { ...baseEnv, DB: fixture.db });

    expect(response?.status).toBe(404);
    expect(fixture.executedAuditActions).not.toContain(action);
  });
});
