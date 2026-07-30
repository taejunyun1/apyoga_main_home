import { describe, expect, it } from "vitest";
import worker from "../src/worker/index";

const env = {
  DB: {} as D1Database,
  ASSETS: {
    fetch: async () => new Response("<!doctype html><title>A.P YOGA</title>", {
      status: 200,
      headers: { "Content-Type": "text/html" },
    }),
  } as Fetcher,
  RESEND_API_KEY: "",
  ADMIN_USERNAME: "",
  ADMIN_PASSWORD: "",
  TURNSTILE_SECRET_KEY: "",
  OPENAI_API_KEY: "",
  PUBLIC_TURNSTILE_SITE_KEY: "",
  ADMIN_NOTIFICATION_EMAIL: "",
  EMAIL_FROM: "",
  SITE_URL: "https://apyoga.co.kr",
};

const expectedHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
};

describe("Worker security headers", () => {
  it.each(["/", "/api/not-found"])("adds browser security headers to %s", async (pathname) => {
    const response = await worker.fetch(
      new Request(`https://apyoga.co.kr${pathname}`),
      env,
      {} as ExecutionContext,
    );

    for (const [name, value] of Object.entries(expectedHeaders)) {
      expect(response.headers.get(name)).toBe(value);
    }
  });

  it("keeps private routes out of search results", async () => {
    const response = await worker.fetch(
      new Request("https://apyoga.co.kr/admin"),
      env,
      {} as ExecutionContext,
    );

    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  });
});
