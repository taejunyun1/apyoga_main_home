import { describe, expect, it } from "vitest";
import {
  ADMIN_PASSWORD_MAX_LENGTH,
  adminSessionCookie,
  hasActiveAdminSession,
  parseAdminCookie,
  verifyAdminCredentials,
} from "../src/worker/admin-auth";
import { handleApiRequest } from "../src/worker/router";

type LoginAttempt = {
  failed_count: number;
  window_started_at: string;
  blocked_until: string | null;
};

function loginDb() {
  const attempts = new Map<string, LoginAttempt>();
  const queries: string[] = [];
  const db = {
    prepare(query: string) {
      queries.push(query);
      let values: unknown[] = [];
      return {
        bind(...next: unknown[]) {
          values = next;
          return this;
        },
        async first<T>() {
          if (query.includes("FROM admin_login_attempts")) {
            return (attempts.get(String(values[0])) ?? null) as T | null;
          }
          return null;
        },
        async run() {
          if (query.startsWith("INSERT INTO admin_login_attempts")) {
            attempts.set(String(values[0]), {
              failed_count: Number(values[1]),
              window_started_at: String(values[2]),
              blocked_until: values[3] === null ? null : String(values[3]),
            });
          } else if (query.startsWith("DELETE FROM admin_login_attempts")) {
            attempts.delete(String(values[0]));
          }
          return { success: true };
        },
      };
    },
  } as unknown as D1Database;
  return { db, attempts, queries };
}

const loginEnv = {
  ADMIN_USERNAME: "admin",
  ADMIN_PASSWORD: "yoga2026",
  RESEND_API_KEY: "",
  TURNSTILE_SECRET_KEY: "",
  OPENAI_API_KEY: "",
  PUBLIC_TURNSTILE_SITE_KEY: "",
  ADMIN_NOTIFICATION_EMAIL: "",
  EMAIL_FROM: "",
  SITE_URL: "https://apyoga.co.kr",
  ASSETS: {} as Fetcher,
};

describe("admin authentication", () => {
  it("extracts only the admin session", () => {
    expect(parseAdminCookie("x=1; ap_space_admin=abc")).toBe("abc");
    expect(parseAdminCookie("x=1; session=abc")).toBeUndefined();
  });

  it("accepts only the configured single username and direct password secret", async () => {
    await expect(verifyAdminCredentials("admin", "yoga2026", {
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "yoga2026",
    })).resolves.toBe(true);
    await expect(verifyAdminCredentials("admin", "incorrect", {
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "yoga2026",
    })).resolves.toBe(false);
    await expect(verifyAdminCredentials("other", "yoga2026", {
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "yoga2026",
    })).resolves.toBe(false);
  });

  it("allows a simple password of up to fourteen characters only", async () => {
    expect(ADMIN_PASSWORD_MAX_LENGTH).toBe(14);
    await expect(verifyAdminCredentials("admin", "yoga2026", {
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "yoga2026",
    })).resolves.toBe(true);
    await expect(verifyAdminCredentials("admin", "this-password-is-too-long", {
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "yoga2026",
    })).resolves.toBe(false);
  });

  it("sets an eight-hour strict admin cookie", () => {
    const value = adminSessionCookie("opaque-session", new Date("2026-07-26T03:00:00Z"));

    expect(value).toContain("ap_space_admin=opaque-session");
    expect(value).toContain("Max-Age=28800");
    expect(value).toContain("HttpOnly");
    expect(value).toContain("Secure");
    expect(value).toContain("SameSite=Strict");
    expect(value).toContain("Path=/api/admin");
  });

  it("does not accept an expired D1 session", async () => {
    const db = {
      prepare() {
        return {
          bind() {
            return {
              async first() {
                return null;
              },
            };
          },
        };
      },
    } as unknown as D1Database;

    await expect(hasActiveAdminSession(
      db,
      "expired-session",
      new Date("2026-07-30T08:00:00.000Z"),
    )).resolves.toBe(false);
  });

  it("rejects an oversized login body before reading credentials", async () => {
    const { db, queries } = loginDb();
    const response = await handleApiRequest(new Request("https://apyoga.co.kr/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Length": "2048" },
      body: JSON.stringify({ username: "admin", password: "yoga2026" }),
    }), { ...loginEnv, DB: db });

    expect(response?.status).toBe(413);
    expect(queries).toEqual([]);
  });

  it("returns a retry delay after five failed production login attempts", async () => {
    const { db } = loginDb();
    let response: Response | undefined;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      response = await handleApiRequest(new Request("https://apyoga.co.kr/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.8" },
        body: JSON.stringify({ username: "admin", password: "incorrect" }),
      }), { ...loginEnv, DB: db });
    }

    expect(response?.status).toBe(429);
    expect(Number(response?.headers.get("Retry-After"))).toBeGreaterThan(0);
    await expect(response?.json()).resolves.toMatchObject({
      error: "Too many login attempts",
      retryAfterSeconds: expect.any(Number),
    });
  });

  it("clears previous failures after a successful login", async () => {
    const { db, attempts, queries } = loginDb();
    await handleApiRequest(new Request("https://apyoga.co.kr/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.9" },
      body: JSON.stringify({ username: "admin", password: "incorrect" }),
    }), { ...loginEnv, DB: db });

    const response = await handleApiRequest(new Request("https://apyoga.co.kr/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.9" },
      body: JSON.stringify({ username: "admin", password: "yoga2026" }),
    }), { ...loginEnv, DB: db });

    expect(response?.status).toBe(200);
    expect(attempts.size).toBe(0);
    expect(queries.some((query) => query.startsWith("DELETE FROM admin_login_attempts"))).toBe(true);
  });
});
