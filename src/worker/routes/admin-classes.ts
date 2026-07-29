import { hasActiveAdminSession, parseAdminCookie } from "../admin-auth";
import type { Env } from "../env";
import { analyzeScheduleImage, type ScheduleImportItem } from "../schedule-image-import";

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
function importedScheduleItems(value: unknown): ScheduleImportItem[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 50) return null;
  const items: ScheduleImportItem[] = [];
  for (const valueItem of value) {
    const item = record(valueItem);
    if (!Number.isInteger(item.weekday) || (item.weekday as number) < 0 || (item.weekday as number) > 6
      || typeof item.startTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(item.startTime)
      || typeof item.title !== "string" || item.title.trim().length < 1 || item.title.length > 120
      || !Number.isInteger(item.displayOrder)) return null;
    items.push({
      weekday: item.weekday as number,
      startTime: item.startTime,
      title: item.title.trim(),
      displayOrder: item.displayOrder as number,
    });
  }
  return items;
}
function auditStatement(db: D1Database, action: string, entityType: string, id: string, details: Record<string, unknown>): D1PreparedStatement {
  return db.prepare("INSERT INTO audit_logs (id, actor_type, action, entity_type, entity_id, details_json) VALUES (?, 'admin', ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), action, entityType, id, JSON.stringify(details));
}
function auditStatementIfTargetExists(db: D1Database, action: string, entityType: string, id: string, details: Record<string, unknown>, table: string): D1PreparedStatement {
  return db.prepare(`INSERT INTO audit_logs (id, actor_type, action, entity_type, entity_id, details_json) SELECT ?, 'admin', ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM ${table} WHERE id = ?)`)
    .bind(crypto.randomUUID(), action, entityType, id, JSON.stringify(details), id);
}
async function mutateWithAudit(db: D1Database, mutation: D1PreparedStatement, action: string, entity: string, id: string, details: Record<string, unknown>): Promise<void> {
  await db.batch([mutation, auditStatement(db, action, entity, id, details)]);
}
async function mutateExistingWithAudit(db: D1Database, mutation: D1PreparedStatement, action: string, entity: string, id: string, details: Record<string, unknown>, table: string, auditFirst = false): Promise<boolean> {
  const audit = auditStatementIfTargetExists(db, action, entity, id, details, table);
  const results = await db.batch(auditFirst ? [audit, mutation] : [mutation, audit]);
  return Number(results[auditFirst ? 1 : 0]?.meta?.changes ?? 0) > 0;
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
  if (request.method === "POST") {
    const id = crypto.randomUUID();
    const suppliedDisplayOrder = optionalInteger(input, "displayOrder");
    const suppliedIsActive = optionalBoolean(input, "isActive");
    const displayOrder = suppliedDisplayOrder === undefined ? 0 : suppliedDisplayOrder;
    const isActive = suppliedIsActive === undefined ? true : suppliedIsActive;
    if (displayOrder === null || isActive === null) return json({ error: "Invalid class content" }, 400);
    if (isSchedule) {
      const weekday = optionalInteger(input, "weekday"); const title = optionalText(input, "title", 120); const startTime = optionalTime(input);
      if (weekday === undefined || weekday === null || weekday < 0 || weekday > 6 || title === undefined || title === null || startTime === false) return json({ error: "Invalid class schedule item" }, 400);
      const persisted = { weekday, startTime: startTime ?? null, title, displayOrder, isActive };
      await mutateWithAudit(env.DB,
        env.DB.prepare("INSERT INTO class_schedule_items (id, weekday, start_time, title, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?)").bind(id, weekday, persisted.startTime, title, displayOrder, Number(isActive)),
        `${entity}_created`, entity, id, persisted);
    } else {
      const name = optionalText(input, "name", 80); const summary = optionalText(input, "summary", 1000);
      if (name === undefined || name === null || summary === undefined || summary === null) return json({ error: "Invalid class definition" }, 400);
      const persisted = { name, summary, displayOrder, isActive };
      await mutateWithAudit(env.DB,
        env.DB.prepare("INSERT INTO class_definitions (id, name, summary, display_order, is_active) VALUES (?, ?, ?, ?, ?)").bind(id, name, summary, displayOrder, Number(isActive)),
        `${entity}_created`, entity, id, persisted);
    }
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
      const persisted = {
        ...(weekday === undefined ? {} : { weekday }),
        ...(startTime === undefined ? {} : { startTime }),
        ...(title === undefined ? {} : { title }),
        ...(displayOrder === undefined ? {} : { displayOrder }),
        ...(isActive === undefined ? {} : { isActive }),
      };
      const updated = await mutateExistingWithAudit(env.DB,
        env.DB.prepare("UPDATE class_schedule_items SET weekday = COALESCE(?, weekday), start_time = CASE WHEN ? THEN ? ELSE start_time END, title = COALESCE(?, title), display_order = COALESCE(?, display_order), is_active = COALESCE(?, is_active), updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(weekday ?? null, startTime !== undefined ? 1 : 0, startTime ?? null, title ?? null, displayOrder ?? null, isActive === undefined ? null : Number(isActive), input.id),
        `${entity}_updated`, entity, input.id, persisted, table);
      if (!updated) return json({ error: "Not found" }, 404);
    } else {
      const name = optionalText(input, "name", 80); const summary = optionalText(input, "summary", 1000);
      if (name === null || summary === null || (name === undefined && summary === undefined && displayOrder === undefined && isActive === undefined)) return json({ error: "Invalid class definition" }, 400);
      const persisted = {
        ...(name === undefined ? {} : { name }),
        ...(summary === undefined ? {} : { summary }),
        ...(displayOrder === undefined ? {} : { displayOrder }),
        ...(isActive === undefined ? {} : { isActive }),
      };
      const updated = await mutateExistingWithAudit(env.DB,
        env.DB.prepare("UPDATE class_definitions SET name = COALESCE(?, name), summary = COALESCE(?, summary), display_order = COALESCE(?, display_order), is_active = COALESCE(?, is_active), updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(name ?? null, summary ?? null, displayOrder ?? null, isActive === undefined ? null : Number(isActive), input.id),
        `${entity}_updated`, entity, input.id, persisted, table);
      if (!updated) return json({ error: "Not found" }, 404);
    }
    return json({ id: input.id });
  }
  if (request.method === "DELETE") {
    if (typeof input.id !== "string" || !input.id) return json({ error: "Invalid class content id" }, 400);
    const deleted = await mutateExistingWithAudit(env.DB, env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(input.id), `${entity}_deleted`, entity, input.id, {}, table, true);
    if (!deleted) return json({ error: "Not found" }, 404);
    return new Response(null, { status: 204 });
  }
  return json({ error: "Not found" }, 404);
}

export async function handleAdminClassesRequest(request: Request, env: Env): Promise<Response | undefined> {
  const path = new URL(request.url).pathname;
  if (!path.startsWith("/api/admin/classes/")) return undefined;
  if (!await hasActiveAdminSession(env.DB, parseAdminCookie(request.headers.get("Cookie")))) return json({ error: "Unauthorized" }, 401);
  if (request.method === "POST" && path === "/api/admin/classes/schedule/import") {
    const images: unknown[] = (await request.formData()).getAll("image");
    if (images.length === 0 || !(images[0] instanceof File)) return json({ error: "시간표 이미지를 선택해 주세요." }, 400);
    if (images.length !== 1) return json({ error: "시간표 이미지는 한 장만 선택해 주세요." }, 400);
    try {
      return json({ items: await analyzeScheduleImage(images[0], env.OPENAI_API_KEY) });
    } catch (error) {
      return json({
        error: error instanceof Error ? error.message : "AI 이미지 분석에 실패했습니다.",
      }, 502);
    }
  }
  if (request.method === "PUT" && path === "/api/admin/classes/schedule") {
    const input = record(await request.json().catch(() => null));
    const items = importedScheduleItems(input.items);
    if (!items) return json({ error: "Invalid class schedule import" }, 400);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM class_schedule_items"),
      ...items.map((item) => env.DB.prepare(
        "INSERT INTO class_schedule_items (id, weekday, start_time, title, display_order, is_active) VALUES (?, ?, ?, ?, ?, 1)",
      ).bind(crypto.randomUUID(), item.weekday, item.startTime, item.title, item.displayOrder)),
      auditStatement(env.DB, "class_schedule_bulk_replaced", "class_schedule", "weekly-schedule", {
        itemCount: items.length,
        source: "image_import",
      }),
    ]);
    return json({ itemCount: items.length });
  }
  if (path === "/api/admin/classes/schedule") return collection(request, env, "schedule");
  if (path === "/api/admin/classes/definitions") return collection(request, env, "definitions");
  return json({ error: "Not found" }, 404);
}
