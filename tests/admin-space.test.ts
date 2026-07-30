import { describe, expect, it } from "vitest";
import { handleApiRequest } from "../src/worker/router";

const env = {
  ADMIN_USERNAME: "admin",
  ADMIN_PASSWORD: "",
  RESEND_API_KEY: "test-key",
  EMAIL_FROM: "A.P YOGA <no-reply@example.com>",
  ADMIN_NOTIFICATION_EMAIL: "admin@example.com",
  DB: undefined as unknown as D1Database,
};

let preparedQueries: string[] = [];

function dbWith(options: {
  session?: boolean;
  booking?: Record<string, unknown>;
  slot?: Record<string, unknown>;
  failBookingUpdate?: boolean;
} = {}): D1Database {
  return {
    prepare(query: string) {
      preparedQueries.push(query);
      return {
        bind(...values: unknown[]) {
          return {
            async all() {
              if (query.includes("FROM admin_sessions")) return { results: options.session ? [{ id: values[0] }] : [] };
              if (query.includes("FROM space_bookings")) return { results: options.booking ? [options.booking] : [] };
              return { results: [] };
            },
            async first() {
              if (query.includes("FROM admin_sessions")) return options.session ? { id: values[0] } : null;
              if (query.includes("FROM space_bookings")) return options.booking ?? null;
              if (query.includes("FROM space_time_slots")) return options.slot ?? null;
              return null;
            },
            async run() {
              if (options.failBookingUpdate && query.startsWith("UPDATE space_bookings SET status")) {
                throw new Error("UNIQUE constraint failed: space_bookings.booking_date, space_bookings.time_slot_id");
              }
              return { success: true, meta: { changes: 1 } };
            },
          };
        },
      } as D1PreparedStatement;
    },
  } as unknown as D1Database;
}

describe("admin space API", () => {
  it("returns availability markers for every date in a requested month", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/space/availability?month=2026-08"), { ...env, DB: dbWith() });

    expect(response?.status).toBe(200);
    await expect(response?.json()).resolves.toMatchObject({
      month: "2026-08",
      dates: expect.arrayContaining([{ date: "2026-08-01", status: "unavailable" }]),
    });
  });

  it("returns the configured Naver reservation destination publicly", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/reservation-settings"), { ...env, DB: dbWith() });

    expect(response?.status).toBe(200);
    await expect(response?.json()).resolves.toMatchObject({
      settings: { naverReservationUrl: "https://pcmap.place.naver.com/place/1046628757/ticket?entry=bmp" },
    });
  });

  it("lists bookings within the selected inclusive date range", async () => {
    preparedQueries = [];
    const response = await handleApiRequest(new Request("https://example.test/api/admin/space/bookings?status=pending&from=2026-08-01&to=2026-08-31", {
      headers: { Cookie: "ap_space_admin=opaque" },
    }), { ...env, DB: dbWith({ session: true }) });

    expect(response?.status).toBe(200);
    expect(preparedQueries.some((query) => query.includes("booking_date >= ?") && query.includes("booking_date <= ?"))).toBe(true);
  });

  it("rejects an unauthenticated rental guide update", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/admin/space/guide", {
      method: "PUT",
      body: JSON.stringify({ capacity: "12명", capacityPublic: true }),
    }), { ...env, DB: dbWith() });

    expect(response?.status).toBe(401);
  });

  it("rejects an admin business route without an active session", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/admin/space/bookings"), {
      ...env, DB: dbWith(),
    });

    expect(response?.status).toBe(401);
  });

  it("rejects reservation setting changes without an active session", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/admin/reservation-settings", {
      method: "PUT",
      body: JSON.stringify({ naverReservationUrl: "https://booking.naver.com/booking/12/bizes/34" }),
    }), { ...env, DB: dbWith() });

    expect(response?.status).toBe(401);
  });

  it("lists bookings for an active session and passes a status filter to D1", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/admin/space/bookings?status=pending", {
      headers: { Cookie: "ap_space_admin=opaque" },
    }), { ...env, DB: dbWith({ session: true, booking: { id: "b1", status: "pending" } }) });

    expect(response?.status).toBe(200);
    expect(await response?.json()).toEqual({ bookings: [{ id: "b1", status: "pending" }] });
  });

  it("keeps the state update successful when applicant email delivery fails", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response("down", { status: 503 });
    try {
      const response = await handleApiRequest(new Request("https://example.test/api/admin/space/bookings/b1/approve", {
        method: "POST", headers: { Cookie: "ap_space_admin=opaque" },
      }), {
        ...env,
        DB: dbWith({ session: true, booking: { id: "b1", email: "guest@example.com", booking_date: "2026-08-10", status: "pending" } }),
      });

      expect(response?.status).toBe(200);
      expect(await response?.json()).toMatchObject({ bookingId: "b1", status: "approved", email: { status: "failed" } });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("saves internal booking details without sending a customer email", async () => {
    const originalFetch = globalThis.fetch;
    let emailRequests = 0;
    globalThis.fetch = async () => {
      emailRequests += 1;
      return new Response(null, { status: 204 });
    };

    try {
      const response = await handleApiRequest(new Request("https://example.test/api/admin/space/bookings/b1", {
        method: "PATCH",
        headers: { Cookie: "ap_space_admin=opaque" },
        body: JSON.stringify({ adminNote: "전화로 확인 예정", rejectionReason: "일정 조율 필요" }),
      }), {
        ...env,
        DB: dbWith({ session: true, booking: { id: "b1", email: "guest@example.com", booking_date: "2026-08-10", status: "pending" } }),
      });

      expect(response?.status).toBe(200);
      expect(await response?.json()).toEqual({ bookingId: "b1", status: "pending" });
      expect(emailRequests).toBe(0);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("does not approve a booking that is no longer pending", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/admin/space/bookings/b1/approve", {
      method: "POST", headers: { Cookie: "ap_space_admin=opaque" },
    }), {
      ...env,
      DB: dbWith({ session: true, booking: { id: "b1", email: "guest@example.com", booking_date: "2026-08-10", status: "rejected" } }),
    });

    expect(response?.status).toBe(409);
  });

  it("returns a conflict when approval collides with another active booking", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/admin/space/bookings/b1/approve", {
      method: "POST", headers: { Cookie: "ap_space_admin=opaque" },
    }), {
      ...env,
      DB: dbWith({
        session: true,
        booking: { id: "b1", email: "guest@example.com", booking_date: "2026-08-10", status: "pending" },
        failBookingUpdate: true,
      }),
    });

    expect(response?.status).toBe(409);
  });

  it.each([
    [{ adminNote: 42 }],
    [{ rejectionReason: "x".repeat(2001) }],
  ])("rejects provided invalid booking note fields", async (body) => {
    const response = await handleApiRequest(new Request("https://example.test/api/admin/space/bookings/b1/approve", {
      method: "POST",
      headers: { Cookie: "ap_space_admin=opaque" },
      body: JSON.stringify(body),
    }), {
      ...env,
      DB: dbWith({ session: true, booking: { id: "b1", email: "guest@example.com", booking_date: "2026-08-10", status: "pending" } }),
    });

    expect(response?.status).toBe(400);
  });

  it("rejects a one-sided slot time edit that would invert its range", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/admin/space/time-slots/morning", {
      method: "PATCH",
      headers: { Cookie: "ap_space_admin=opaque" },
      body: JSON.stringify({ startTime: "22:00" }),
    }), {
      ...env,
      DB: dbWith({ session: true, slot: { id: "morning", start_time: "09:00", end_time: "12:00" } }),
    });

    expect(response?.status).toBe(400);
  });

  it("rejects an impossible blocked-slot calendar date", async () => {
    const response = await handleApiRequest(new Request("https://example.test/api/admin/space/blocked-slots", {
      method: "POST",
      headers: { Cookie: "ap_space_admin=opaque" },
      body: JSON.stringify({ bookingDate: "2026-02-31" }),
    }), { ...env, DB: dbWith({ session: true }) });

    expect(response?.status).toBe(400);
  });
});
