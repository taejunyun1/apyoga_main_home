import { describe, expect, it, vi } from "vitest";
import {
  SpaceBookingConflictError,
  SpaceBookingPastDateError,
  activeSpaceBookingStatuses,
  createSpaceBooking,
} from "../src/worker/space-bookings";
import { getDateAvailability } from "../src/worker/availability";
import { handleApiRequest } from "../src/worker/router";

const booking = {
  name: "김요가",
  phone: "010-1234-5678",
  email: "guest@example.com",
  bookingDate: "2026-08-10",
  timeSlotId: "morning",
  guestCount: 4,
  purpose: "워크숍",
  requestMessage: "",
  privacyConsent: true,
  termsConsent: true,
  website: "",
};

const slots = [
  {
    id: "morning",
    label: "오전",
    start_time: "09:00",
    end_time: "12:00",
    is_active: 1,
    display_order: 1,
    booked: 0,
    blocked: 0,
  },
  {
    id: "afternoon",
    label: "오후",
    start_time: "13:00",
    end_time: "16:00",
    is_active: 1,
    display_order: 2,
    booked: 0,
    blocked: 1,
  },
];

function dbWith(options: { insertError?: Error } = {}): D1Database {
  return {
    prepare(query: string) {
      return {
        bind(...values: unknown[]) {
          return {
            async all() {
              if (query.includes("space_time_slots")) {
                return { results: slots };
              }
              return { results: [] };
            },
            async run() {
              if (options.insertError) throw options.insertError;
              return { success: true, meta: { changes: 1 } };
            },
            values,
          };
        },
      } as D1PreparedStatement;
    },
  } as unknown as D1Database;
}

describe("space bookings", () => {
  it("blocks only active rental statuses", () => {
    expect(activeSpaceBookingStatuses).toEqual(["pending", "approved"]);
  });

  it("marks blocked time slots unavailable", async () => {
    const availability = await getDateAvailability(dbWith(), "2026-08-10");

    expect(availability).toEqual([
      expect.objectContaining({ id: "morning", available: true }),
      expect.objectContaining({ id: "afternoon", available: false, reason: "blocked" }),
    ]);
  });

  it("maps a D1 active-booking unique collision to a booking conflict", async () => {
    await expect(
      createSpaceBooking(dbWith({ insertError: new Error("UNIQUE constraint failed") }), booking),
    ).rejects.toBeInstanceOf(SpaceBookingConflictError);
  });

  it("rejects a past booking date before querying availability", async () => {
    await expect(
      createSpaceBooking(dbWith(), { ...booking, bookingDate: "2020-01-01" }),
    ).rejects.toBeInstanceOf(SpaceBookingPastDateError);
  });

  it("rejects a past booking date submitted to the public API", async () => {
    const response = await handleApiRequest(
      new Request("https://example.test/api/space/bookings", {
        method: "POST",
        body: JSON.stringify({ ...booking, bookingDate: "2020-01-01" }),
      }),
      dbWith(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "입력값을 확인해 주세요." });
  });

  it("returns date availability and conflict JSON from the public API", async () => {
    const availabilityResponse = await handleApiRequest(
      new Request("https://example.test/api/space/availability/2026-08-10"),
      dbWith(),
    );
    const conflictResponse = await handleApiRequest(
      new Request("https://example.test/api/space/bookings", {
        method: "POST",
        body: JSON.stringify(booking),
      }),
      dbWith({ insertError: new Error("UNIQUE constraint failed") }),
    );

    expect(availabilityResponse.status).toBe(200);
    expect(await availabilityResponse.json()).toEqual({ date: "2026-08-10", slots: expect.any(Array) });
    expect(conflictResponse.status).toBe(409);
    expect(await conflictResponse.json()).toEqual({ error: "이미 신청된 시간대입니다." });
  });

  it("fails closed when configured Turnstile verification has no token", async () => {
    const response = await handleApiRequest(
      new Request("https://example.test/api/space/bookings", {
        method: "POST",
        body: JSON.stringify({ ...booking, turnstileToken: "" }),
      }),
      {
        DB: dbWith(),
        TURNSTILE_SECRET_KEY: "turnstile-secret",
        PUBLIC_TURNSTILE_SITE_KEY: "site-key",
        ADMIN_USERNAME: "admin",
        ADMIN_PASSWORD_HASH: "unused",
        RESEND_API_KEY: "test-key",
        EMAIL_FROM: "A.P YOGA <no-reply@example.com>",
        ADMIN_NOTIFICATION_EMAIL: "admin@example.com",
        SITE_URL: "https://example.test",
        ASSETS: undefined as unknown as Fetcher,
      },
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "보안 확인을 완료해 주세요." });
  });

  it("fails closed before database access when the Turnstile secret is missing", async () => {
    const prepare = vi.fn(() => {
      throw new Error("database must not be accessed before Turnstile verification");
    });
    const response = await handleApiRequest(
      new Request("https://example.test/api/space/bookings", {
        method: "POST",
        body: JSON.stringify({ ...booking, turnstileToken: "visitor-token" }),
      }),
      {
        DB: { prepare } as unknown as D1Database,
        TURNSTILE_SECRET_KEY: "",
        PUBLIC_TURNSTILE_SITE_KEY: "site-key",
        ADMIN_USERNAME: "admin",
        ADMIN_PASSWORD_HASH: "unused",
        RESEND_API_KEY: "test-key",
        EMAIL_FROM: "A.P YOGA <no-reply@example.com>",
        ADMIN_NOTIFICATION_EMAIL: "admin@example.com",
        SITE_URL: "https://example.test",
        ASSETS: undefined as unknown as Fetcher,
      },
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "보안 확인을 완료해 주세요." });
    expect(prepare).not.toHaveBeenCalled();
  });
});
