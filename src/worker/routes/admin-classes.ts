import { hasActiveAdminSession, parseAdminCookie } from "../admin-auth";
import type { Env } from "../env";

function json(body: unknown, status = 200): Response { return Response.json(body, { status }); }
function record(value: unknown): Record<string, unknown> { return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}; }
function optionalText(input: Record<string, unknown>, key: string, max: number): string | undefined | null {
  if (!(key in input)) return undefined;
  return typeof input[key] === "string" && input[key].trim().length >= 1 && input[key].trim().length <= max ? input[key].trim() : null;
}
function optionalInteger(input: Record<string, unknown>, key: string): number | undefined | null {
  if (!(key in input)) return undefined;
  return typeof input[key] === "number" && Number.isInteger(input[key]) ? input[key] : null;
}
function optionalBoolean(input: Record<string, unknown>, key: string): boolean | undefined | null {
  if (!(key in input)) return undefined;
  return typeof input[key] === "boolean" ? input[key] : null;
}
function optionalTime(input: Record<string, unknown>): string | null | undefined | false {
  if (!("startTime" in input)) return undefined;
  return input.startTime === null || (typeof input.startTime === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(input.startTime)) ? input.startTime as string | null : false;
}
async function audit(db: D1Database, action: string, entityType: string, id: string, details: unknown) {
  await db.prepare("INSERT INTO audit_logs (id, actor_type, action, entity_type, entity_id, details_json) VALUES (?, 'admin', ?, ?, ?, ?)").bind(crypto.randomUUID(), action, entityType, id, JSON.stringify(details)).run();
}

async function collection(request: Request, env: Env, kind: "schedule" | "definitions"): Promise<Response> {
  const isSchedule = kind === "schedule";
  const table = isSchedule ? "class_schedule_items" : "class_definitions";
  const entity = isSchedule ? "class_schedule_item" : "class_definition";
  if (request.method === "GET") {
    const result = await env.DB.prepare(`SELECT * FROM ${table} ORDER BY display_order, id`).bind().all();
    return json({ [kind]: result.results });
  }
  const input = record(await request.json().catch(() => null));
  const id = typeof input.id === "string" && input.id ? input.id : crypto.randomUUID();
  if (request.method === "POST") {
    const displayOrder = optionalInteger(input, "displayOrder") ?? 0;
    const isActive = optionalBoolean(input, "isActive") ?? true;
    if (displayOrder === null || isActive === null) return json({ error: "Invalid class content" }, 400);
    if (isSchedule) {
      const weekday = optionalInteger(input, "weekday"); const title = optionalText(input, "title", 120); const startTime = optionalTime(input);
      if (weekday === undefined || weekday === null || weekday < 0 || weekday > 6 || title === undefined || title === null || startTime === false || startTime === undefined) return json({ error: "Invalid class schedule item" }, 400);
      await env.DB.prepare("INSERT INTO class_schedule_items (id, weekday, start_time, title, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?)").bind(id, weekday, startTime, title, displayOrder, Number(isActive)).run();
    } else {
      const name = optionalText(input, "name", 80); const summary = optionalText(input, "summary", 1000);
      if (name === undefined || name === null || summary === undefined || summary === null) return json({ error: "Invalid class definition" }, 400);
      await env.DB.prepare("INSERT INTO class_definitions (id, name, summary, display_order, is_active) VALUES (?, ?, ?, ?, ?)").bind(id, name, summary, displayOrder, Number(isActive)).run();
    }
    await audit(env.DB, `${entity}_created`, entity, id, input);
    return json({ id }, 201);
  }
  if (request.method === "PATCH") {
    if (typeof input.id !== "string" || !input.id) return json({ error: "Invalid class content id" }, 400);
    const displayOrder = optionalInteger(input, "displayOrder"); const isActive = optionalBoolean(input, "isActive");
    if (displayOrder === null || isActive === null) return json({ error: "Invalid class content" }, 400);
    if (isSchedule) {
      const weekday = optionalInteger(input, "weekday"); const title = optionalText(input, "title", 120); const startTime = optionalTime(input);
      if (weekday === null || (typeof weekday === "number" && (weekday < 0 || weekday > 6)) || title === null || startTime === false) return json({ error: "Invalid class schedule item" }, 400);
      if (weekday === undefined && title === undefined && startTime === undefined && displayOrder === undefined && isActive === undefined) return json({ error: "Invalid class schedule item" }, 400);
      await env.DB.prepare("UPDATE class_schedule_items SET weekday = COALESCE(?, weekday), start_time = CASE WHEN ? THEN ? ELSE start_time END, title = COALESCE(?, title), display_order = COALESCE(?, display_order), is_active = COALESCE(?, is_active), updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(weekday ?? null, startTime !== undefined ? 1 : 0, startTime ?? null, title ?? null, displayOrder ?? null, isActive === undefined ? null : Number(isActive), input.id).run();
    } else {
      const name = optionalText(input, "name", 80); const summary = optionalText(input, "summary", 1000);
      if (name === null || summary === null || (name === undefined && summary === undefined && displayOrder === undefined && isActive === undefined)) return json({ error: "Invalid class definition" }, 400);
      await env.DB.prepare("UPDATE class_definitions SET name = COALESCE(?, name), summary = COALESCE(?, summary), display_order = COALESCE(?, display_order), is_active = COALESCE(?, is_active), updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(name ?? null, summary ?? null, displayOrder ?? null, isActive === undefined ? null : Number(isActive), input.id).run();
    }
    await audit(env.DB, `${entity}_updated`, entity, input.id, input); return json({ id: input.id });
  }
  if (request.method === "DELETE") {
    if (typeof input.id !== "string" || !input.id) return json({ error: "Invalid class content id" }, 400);
    await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(input.id).run(); await audit(env.DB, `${entity}_deleted`, entity, input.id, {}); return new Response(null, { status: 204 });
  }
  return json({ error: "Not found" }, 404);
}

export async function handleAdminClassesRequest(request: Request, env: Env): Promise<Response | undefined> {
  const path = new URL(request.url).pathname;
  if (!path.startsWith("/api/admin/classes/")) return undefined;
  if (!await hasActiveAdminSession(env.DB, parseAdminCookie(request.headers.get("Cookie")))) return json({ error: "Unauthorized" }, 401);
  if (path === "/api/admin/classes/schedule") return collection(request, env, "schedule");
  if (path === "/api/admin/classes/definitions") return collection(request, env, "definitions");
  return json({ error: "Not found" }, 404);
}
