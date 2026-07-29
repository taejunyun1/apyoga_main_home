import type { SpaceBookingStatus } from "../../types";
import type { Env } from "../env";
import { sendEmail, type EmailDeliveryResult } from "../email";
import { getAdminRentalGuide, saveRentalGuide } from "../rental-guide";
import { applicantRentalEmail, type RentalEmailBooking } from "../rental-email-content";

interface BookingRow extends RentalEmailBooking {
  id: string;
  booking_date?: string;
  start_time?: string;
  end_time?: string;
  guest_count?: number;
  request_message?: string;
  rejection_reason?: string | null;
  status: SpaceBookingStatus;
}

interface SlotRow {
  id: string;
  start_time: string;
  end_time: string;
}

const bookingStatuses: SpaceBookingStatus[] = ["pending", "approved", "rejected", "cancelled", "completed"];
const statusActions = ["approve", "reject", "cancel", "complete"] as const;
type StatusAction = typeof statusActions[number];

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function optionalString(value: unknown, maximum = 2000): string | undefined {
  return typeof value === "string" && value.trim().length <= maximum ? value.trim() : undefined;
}

function optionalInputString(input: Record<string, unknown>, key: string, maximum = 2000): { valid: boolean; value?: string } {
  if (!(key in input)) return { valid: true };
  const value = input[key];
  if (typeof value !== "string" || value.trim().length > maximum) return { valid: false };
  return { valid: true, value: value.trim() };
}

function isActiveBookingConflict(error: unknown): boolean {
  return error instanceof Error && /UNIQUE constraint failed: space_bookings\.booking_date, space_bookings\.time_slot_id/i.test(error.message);
}

function validDate(value: string | null): value is string {
  if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function validTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

async function audit(db: D1Database, action: string, entityType: string, entityId: string, details: unknown): Promise<void> {
  await db.prepare(
    "INSERT INTO audit_logs (id, actor_type, action, entity_type, entity_id, details_json) VALUES (?, 'admin', ?, ?, ?, ?)",
  ).bind(crypto.randomUUID(), action, entityType, entityId, JSON.stringify(details)).run();
}

function bookingEmailData(booking: BookingRow): RentalEmailBooking {
  return {
    name: booking.name ?? "신청자", phone: booking.phone ?? "", email: booking.email,
    bookingDate: booking.bookingDate ?? booking.booking_date ?? "", startTime: booking.startTime ?? booking.start_time ?? "",
    endTime: booking.endTime ?? booking.end_time ?? "", guestCount: booking.guestCount ?? booking.guest_count ?? 0,
    purpose: booking.purpose ?? "", requestMessage: booking.requestMessage ?? booking.request_message ?? "",
  };
}

function eventForStatus(status: SpaceBookingStatus): "booking_received" | "booking_approved" | "booking_rejected" | "booking_cancelled" {
  if (status === "approved") return "booking_approved";
  if (status === "rejected") return "booking_rejected";
  if (status === "cancelled") return "booking_cancelled";
  return "booking_received";
}

async function applicantEmail(env: Env, booking: BookingRow, eventType: "booking_received" | "booking_approved" | "booking_rejected" | "booking_cancelled", rejectionReason?: string): Promise<EmailDeliveryResult> {
  const content = applicantRentalEmail(eventType, bookingEmailData(booking), rejectionReason);
  return sendEmail({
    db: env.DB,
    apiKey: env.RESEND_API_KEY,
    from: env.EMAIL_FROM,
    bookingId: booking.id,
    eventType,
    recipient: booking.email,
    subject: content.subject,
    text: content.text,
  });
}

async function getBooking(db: D1Database, id: string): Promise<BookingRow | null> {
  return db.prepare("SELECT * FROM space_bookings WHERE id = ?").bind(id).first<BookingRow>();
}

async function listBookings(url: URL, db: D1Database): Promise<Response> {
  const status = url.searchParams.get("status");
  const date = url.searchParams.get("date");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (status !== null && !bookingStatuses.includes(status as SpaceBookingStatus)) return json({ error: "Invalid status" }, 400);
  if (date !== null && !validDate(date)) return json({ error: "Invalid date" }, 400);
  if (from !== null && !validDate(from)) return json({ error: "Invalid from" }, 400);
  if (to !== null && !validDate(to)) return json({ error: "Invalid to" }, 400);
  if (from !== null && to !== null && from > to) return json({ error: "Invalid date range" }, 400);
  const where: string[] = [];
  const values: string[] = [];
  if (status) { where.push("status = ?"); values.push(status); }
  if (date) { where.push("booking_date = ?"); values.push(date); }
  if (from) { where.push("booking_date >= ?"); values.push(from); }
  if (to) { where.push("booking_date <= ?"); values.push(to); }
  const result = await db.prepare(`SELECT * FROM space_bookings${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY booking_date, start_time, created_at DESC`).bind(...values).all();
  return json({ bookings: result.results });
}

async function rentalGuide(request: Request, env: Env): Promise<Response> {
  if (request.method === "GET") return json({ guide: await getAdminRentalGuide(env.DB) });
  if (request.method !== "PUT") return json({ error: "Not found" }, 404);
  try {
    const guide = await saveRentalGuide(env.DB, await request.json().catch(() => null));
    await audit(env.DB, "rental_guide_updated", "space_rental_guide", "1", guide);
    return json({ guide });
  } catch (error) {
    if (error instanceof Error && error.message === "Invalid rental guide") return json({ error: error.message }, 400);
    throw error;
  }
}

async function mutateBooking(request: Request, env: Env, id: string, action: StatusAction): Promise<Response> {
  const booking = await getBooking(env.DB, id);
  if (!booking) return json({ error: "Not found" }, 404);
  const input = request.method === "POST" ? asRecord(await request.json().catch(() => ({}))) : {};
  const adminNoteInput = optionalInputString(input, "adminNote");
  const rejectionReasonInput = optionalInputString(input, "rejectionReason");
  if (!adminNoteInput.valid || !rejectionReasonInput.valid) return json({ error: "Invalid booking update" }, 400);
  const adminNote = adminNoteInput.value;
  const rejectionReason = rejectionReasonInput.value;
  const status = action === "approve" ? "approved" : action === "reject" ? "rejected" : action === "cancel" ? "cancelled" : "completed";
  const allowedCurrentStatuses: Record<StatusAction, SpaceBookingStatus[]> = {
    approve: ["pending"],
    reject: ["pending"],
    cancel: ["pending", "approved"],
    complete: ["approved"],
  };
  if (!allowedCurrentStatuses[action].includes(booking.status)) return json({ error: "Invalid booking status transition" }, 409);
  try {
    await env.DB.prepare(
      "UPDATE space_bookings SET status = ?, admin_note = COALESCE(?, admin_note), rejection_reason = COALESCE(?, rejection_reason), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    ).bind(status, adminNote ?? null, rejectionReason ?? null, id).run();
  } catch (error) {
    if (isActiveBookingConflict(error)) return json({ error: "Selected time slot already has an active booking" }, 409);
    throw error;
  }
  const changed: BookingRow = { ...booking, status };
  await audit(env.DB, `booking_${action}`, "space_booking", id, { status, adminNote, rejectionReason });
  const email = await applicantEmail(env, changed, eventForStatus(status), status === "rejected" ? rejectionReason : undefined);
  return json({ bookingId: id, status, email });
}

async function updateBooking(request: Request, env: Env, id: string): Promise<Response> {
  const booking = await getBooking(env.DB, id);
  if (!booking) return json({ error: "Not found" }, 404);
  const input = asRecord(await request.json().catch(() => ({})));
  const adminNoteInput = optionalInputString(input, "adminNote");
  const rejectionReasonInput = optionalInputString(input, "rejectionReason");
  if (!adminNoteInput.valid || !rejectionReasonInput.valid || (adminNoteInput.value === undefined && rejectionReasonInput.value === undefined)) return json({ error: "Invalid booking update" }, 400);
  const adminNote = adminNoteInput.value;
  const rejectionReason = rejectionReasonInput.value;
  await env.DB.prepare(
    "UPDATE space_bookings SET admin_note = COALESCE(?, admin_note), rejection_reason = COALESCE(?, rejection_reason), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
  ).bind(adminNote ?? null, rejectionReason ?? null, id).run();
  await audit(env.DB, "booking_updated", "space_booking", id, { adminNote, rejectionReason });
  return json({ bookingId: id, status: booking.status });
}

async function blockedSlots(request: Request, url: URL, env: Env): Promise<Response> {
  if (request.method === "GET") {
    const result = await env.DB.prepare("SELECT * FROM space_blocked_slots ORDER BY booking_date, time_slot_id").bind().all();
    return json({ blockedSlots: result.results });
  }
  if (request.method === "POST") {
    const input = asRecord(await request.json().catch(() => ({})));
    const bookingDate = optionalString(input.bookingDate, 10);
    const timeSlotId = input.timeSlotId === null || input.timeSlotId === undefined ? null : optionalString(input.timeSlotId, 80);
    const reason = optionalString(input.reason);
    if (!bookingDate || !validDate(bookingDate) || (input.timeSlotId !== null && input.timeSlotId !== undefined && !timeSlotId)) return json({ error: "Invalid block" }, 400);
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO space_blocked_slots (id, booking_date, time_slot_id, reason) VALUES (?, ?, ?, ?)").bind(id, bookingDate, timeSlotId, reason ?? null).run();
    await audit(env.DB, "blocked_slot_created", "space_blocked_slot", id, { bookingDate, timeSlotId, reason });
    return json({ id, bookingDate, timeSlotId, reason }, 201);
  }
  const id = url.pathname.match(/^\/api\/admin\/space\/blocked-slots\/([^/]+)$/)?.[1] ?? url.searchParams.get("id");
  if (request.method === "DELETE" && id) {
    await env.DB.prepare("DELETE FROM space_blocked_slots WHERE id = ?").bind(id).run();
    await audit(env.DB, "blocked_slot_deleted", "space_blocked_slot", id, {});
    return new Response(null, { status: 204 });
  }
  return json({ error: "Not found" }, 404);
}

async function updateSlot(request: Request, env: Env, id: string): Promise<Response> {
  const input = asRecord(await request.json().catch(() => ({})));
  const label = optionalString(input.label, 80);
  const startTime = input.startTime === undefined ? undefined : validTime(input.startTime) ? input.startTime : null;
  const endTime = input.endTime === undefined ? undefined : validTime(input.endTime) ? input.endTime : null;
  const isActive = input.isActive === undefined ? undefined : typeof input.isActive === "boolean" ? input.isActive : null;
  const displayOrder = input.displayOrder === undefined ? undefined : typeof input.displayOrder === "number" && Number.isInteger(input.displayOrder) ? input.displayOrder : null;
  if ((!label && input.label !== undefined) || startTime === null || endTime === null || isActive === null || displayOrder === null) return json({ error: "Invalid time slot" }, 400);
  if (label === undefined && startTime === undefined && endTime === undefined && isActive === undefined && displayOrder === undefined) return json({ error: "Invalid time slot" }, 400);
  const current = await env.DB.prepare("SELECT id, start_time, end_time FROM space_time_slots WHERE id = ?").bind(id).first<SlotRow>();
  if (!current) return json({ error: "Not found" }, 404);
  if ((startTime ?? current.start_time) >= (endTime ?? current.end_time)) return json({ error: "Invalid time slot" }, 400);
  await env.DB.prepare(
    "UPDATE space_time_slots SET label = COALESCE(?, label), start_time = COALESCE(?, start_time), end_time = COALESCE(?, end_time), is_active = COALESCE(?, is_active), display_order = COALESCE(?, display_order), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
  ).bind(label ?? null, startTime ?? null, endTime ?? null, isActive === undefined ? null : Number(isActive), displayOrder ?? null, id).run();
  await audit(env.DB, "time_slot_updated", "space_time_slot", id, { label, startTime, endTime, isActive, displayOrder });
  return json({ id });
}

export async function handleAdminSpaceRequest(request: Request, env: Env): Promise<Response | undefined> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/admin/space/")) return undefined;
  if (request.method === "GET" && url.pathname === "/api/admin/space/bookings") return listBookings(url, env.DB);
  if (url.pathname === "/api/admin/space/guide") return rentalGuide(request, env);
  const bookingMatch = url.pathname.match(/^\/api\/admin\/space\/bookings\/([^/]+)$/);
  if (request.method === "GET" && bookingMatch) {
    const booking = await getBooking(env.DB, bookingMatch[1]);
    return booking ? json({ booking }) : json({ error: "Not found" }, 404);
  }
  if (request.method === "PATCH" && bookingMatch) return updateBooking(request, env, bookingMatch[1]);
  const actionMatch = url.pathname.match(/^\/api\/admin\/space\/bookings\/([^/]+)\/(approve|reject|cancel|complete)$/);
  if (request.method === "POST" && actionMatch) return mutateBooking(request, env, actionMatch[1], actionMatch[2] as StatusAction);
  if (url.pathname === "/api/admin/space/blocked-slots" || /^\/api\/admin\/space\/blocked-slots\/[^/]+$/.test(url.pathname)) return blockedSlots(request, url, env);
  if (request.method === "GET" && url.pathname === "/api/admin/space/time-slots") {
    const result = await env.DB.prepare("SELECT * FROM space_time_slots ORDER BY display_order, id").bind().all();
    return json({ slots: result.results });
  }
  const slotMatch = url.pathname.match(/^\/api\/admin\/space\/time-slots\/([^/]+)$/);
  if (request.method === "PATCH" && slotMatch) return updateSlot(request, env, slotMatch[1]);
  return json({ error: "Not found" }, 404);
}
