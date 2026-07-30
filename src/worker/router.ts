import { getDateAvailability, getMonthAvailability } from "./availability";
import {
  adminSessionCookie,
  createAdminSession,
  deleteAdminSession,
  expiredAdminSessionCookie,
  hasActiveAdminSession,
  parseAdminCookie,
  verifyAdminCredentials,
} from "./admin-auth";
import { sendEmail } from "./email";
import type { Env } from "./env";
import { handleAdminSpaceRequest } from "./routes/admin-space";
import { getPublicClassContent } from "./class-content";
import { handleAdminClassesRequest } from "./routes/admin-classes";
import { handleAdminReservationSettingsRequest } from "./routes/admin-reservation-settings";
import {
  SpaceBookingConflictError,
  SpaceBookingPastDateError,
  SpaceBookingUnavailableError,
  createSpaceBooking,
} from "./space-bookings";
import { parseSpaceBooking } from "./validation";
import { verifyTurnstileToken } from "./turnstile";
import { getPublicRentalGuide } from "./rental-guide";
import { adminRentalRequestEmail, applicantRentalEmail, type RentalEmailBooking } from "./rental-email-content";
import { getReservationSettings } from "./reservation-settings";
import { parseInteractionEvent, recordInteractionEvent } from "./analytics";
import { handleAdminInsightsRequest } from "./routes/admin-insights";
import {
  clearLoginFailures,
  getLoginLimit,
  loginIdentifierHash,
  recordLoginFailure,
} from "./admin-login-rate-limit";

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

function loginLimitedResponse(retryAfterSeconds: number): Response {
  return Response.json(
    { error: "Too many login attempts", retryAfterSeconds },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  );
}

type ApiEnvironment = Env | D1Database;

function isD1Database(value: ApiEnvironment): value is D1Database {
  return typeof (value as D1Database).prepare === "function";
}

function databaseFrom(value: ApiEnvironment): D1Database {
  return isD1Database(value) ? value : value.DB;
}

function adminEnvironment(value: ApiEnvironment): Env | undefined {
  return isD1Database(value) ? undefined : value;
}

async function handleAdminAuthRequest(request: Request, env: Env): Promise<Response | undefined> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/admin/")) return undefined;
  const sessionId = parseAdminCookie(request.headers.get("Cookie"));
  if (request.method === "POST" && url.pathname === "/api/admin/login") {
    const contentLength = Number(request.headers.get("Content-Length") ?? 0);
    if (Number.isFinite(contentLength) && contentLength > 1024) {
      return json({ error: "Request body too large" }, 413);
    }
    const loginText = await request.text();
    if (loginText.length > 1024) return json({ error: "Request body too large" }, 413);
    const body = (() => {
      try { return JSON.parse(loginText) as unknown; } catch { return null; }
    })();
    const input = body !== null && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
    const username = typeof input.username === "string" ? input.username : "";
    const password = typeof input.password === "string" ? input.password : "";
    const identifierHash = await loginIdentifierHash(
      request.headers.get("CF-Connecting-IP") ?? "unknown",
      username,
    );
    const currentLimit = await getLoginLimit(env.DB, identifierHash);
    if (currentLimit.limited) return loginLimitedResponse(currentLimit.retryAfterSeconds);
    if (!await verifyAdminCredentials(username, password, env)) {
      const nextLimit = await recordLoginFailure(env.DB, identifierHash);
      if (nextLimit.limited) return loginLimitedResponse(nextLimit.retryAfterSeconds);
      return json({ error: "Invalid credentials" }, 401);
    }
    await clearLoginFailures(env.DB, identifierHash);
    const session = await createAdminSession(env.DB);
    return new Response(JSON.stringify({ authenticated: true, expiresAt: session.expiresAt }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Set-Cookie": adminSessionCookie(session.id) },
    });
  }
  if (request.method === "POST" && url.pathname === "/api/admin/logout") {
    await deleteAdminSession(env.DB, sessionId);
    return new Response(JSON.stringify({ authenticated: false }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Set-Cookie": expiredAdminSessionCookie() },
    });
  }
  if (request.method === "GET" && url.pathname === "/api/admin/session") {
    return json({ authenticated: await hasActiveAdminSession(env.DB, sessionId) });
  }
  const isProtectedAdminRoute = url.pathname.startsWith("/api/admin/space/")
    || url.pathname.startsWith("/api/admin/classes/")
    || url.pathname === "/api/admin/reservation-settings"
    || url.pathname === "/api/admin/analytics"
    || url.pathname === "/api/admin/audit-logs";
  if (!isProtectedAdminRoute) return undefined;
  if (!await hasActiveAdminSession(env.DB, sessionId)) return json({ error: "Unauthorized" }, 401);
  if (url.pathname.startsWith("/api/admin/classes/")) return handleAdminClassesRequest(request, env);
  if (url.pathname === "/api/admin/reservation-settings") return handleAdminReservationSettingsRequest(request, env);
  if (url.pathname === "/api/admin/analytics" || url.pathname === "/api/admin/audit-logs") {
    return handleAdminInsightsRequest(request, env);
  }
  return handleAdminSpaceRequest(request, env);
}

async function sendBookingReceivedEmails(env: Env, bookingId: string, booking: RentalEmailBooking): Promise<void> {
  const applicant = applicantRentalEmail("booking_received", booking);
  const admin = adminRentalRequestEmail(booking);
  await Promise.all([
    sendEmail({
      db: env.DB, apiKey: env.RESEND_API_KEY, from: env.EMAIL_FROM, bookingId, eventType: "booking_received",
      recipient: booking.email, subject: applicant.subject, text: applicant.text,
    }),
    sendEmail({
      db: env.DB, apiKey: env.RESEND_API_KEY, from: env.EMAIL_FROM, bookingId, eventType: "booking_received_admin",
      recipient: env.ADMIN_NOTIFICATION_EMAIL, subject: admin.subject, text: admin.text,
    }),
  ]);
}

export async function handleApiRequest(request: Request, environment: ApiEnvironment): Promise<Response | undefined> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/")) return undefined;
  const db = databaseFrom(environment);
  const env = adminEnvironment(environment);

  if (request.method === "GET" && url.pathname === "/api/classes/content") return json(await getPublicClassContent(db));
  if (request.method === "GET" && url.pathname === "/api/space/guide") return json({ guide: await getPublicRentalGuide(db) });
  if (request.method === "GET" && url.pathname === "/api/reservation-settings") return json({ settings: await getReservationSettings(db) });
  if (request.method === "POST" && url.pathname === "/api/analytics/events") {
    const contentLength = Number(request.headers.get("Content-Length") ?? 0);
    if (Number.isFinite(contentLength) && contentLength > 512) return json({ error: "Invalid event" }, 400);
    const text = await request.text();
    if (text.length > 512) return json({ error: "Invalid event" }, 400);
    const payload = (() => {
      try { return JSON.parse(text) as unknown; } catch { return null; }
    })();
    const event = parseInteractionEvent(payload);
    if (!event) return json({ error: "Invalid event" }, 400);
    await recordInteractionEvent(db, event);
    return new Response(null, { status: 204 });
  }

  if (env) {
    const adminResponse = await handleAdminAuthRequest(request, env);
    if (adminResponse) return adminResponse;
  }

  const dateMatch = url.pathname.match(/^\/api\/space\/availability\/(\d{4}-\d{2}-\d{2})$/);
  const month = url.searchParams.get("month");
  if (request.method === "GET" && url.pathname === "/api/space/config") {
    return json({ turnstileSiteKey: env?.PUBLIC_TURNSTILE_SITE_KEY ?? "" });
  }
  if (request.method === "GET" && dateMatch) {
    const date = dateMatch[1];
    return json({ date, slots: await getDateAvailability(db, date) });
  }
  if (request.method === "GET" && url.pathname === "/api/space/availability" && month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return json({ month, dates: await getMonthAvailability(db, month) });
  }

  if (request.method === "POST" && url.pathname === "/api/space/bookings") {
    try {
      const body = await request.json();
      if (env && !await verifyTurnstileToken(typeof (body as Record<string, unknown>)?.turnstileToken === "string" ? (body as Record<string, string>).turnstileToken : "", env.TURNSTILE_SECRET_KEY, request.headers.get("CF-Connecting-IP"))) {
        return json({ error: "보안 확인을 완료해 주세요." }, 400);
      }
      const input = parseSpaceBooking(body);
      const result = await createSpaceBooking(db, input);
      if (env) await sendBookingReceivedEmails(env, result.bookingId, {
        name: input.name, phone: input.phone, email: input.email, bookingDate: input.bookingDate,
        startTime: result.startTime, endTime: result.endTime, guestCount: input.guestCount,
        purpose: input.purpose, requestMessage: input.requestMessage,
      });
      return json(result, 201);
    } catch (error) {
      if (error instanceof SpaceBookingConflictError) return json({ error: error.message }, 409);
      if (error instanceof SpaceBookingUnavailableError) return json({ error: error.message }, 409);
      if (error instanceof SpaceBookingPastDateError) return json({ error: error.message }, 400);
      return json({ error: "입력값을 확인해 주세요." }, 400);
    }
  }

  return json({ error: "Not found" }, 404);
}
