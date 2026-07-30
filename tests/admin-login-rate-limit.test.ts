import { describe, expect, it } from "vitest";
import {
  clearLoginFailures,
  getLoginLimit,
  loginIdentifierHash,
  recordLoginFailure,
} from "../src/worker/admin-login-rate-limit";

type AttemptRow = {
  identifier_hash: string;
  failed_count: number;
  window_started_at: string;
  blocked_until: string | null;
  updated_at: string;
};

function rateLimitDb() {
  const rows = new Map<string, AttemptRow>();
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
          return (rows.get(String(values[0])) ?? null) as T | null;
        },
        async run() {
          if (query.startsWith("DELETE")) {
            rows.delete(String(values[0]));
          } else if (query.startsWith("INSERT")) {
            rows.set(String(values[0]), {
              identifier_hash: String(values[0]),
              failed_count: Number(values[1]),
              window_started_at: String(values[2]),
              blocked_until: values[3] === null ? null : String(values[3]),
              updated_at: String(values[4]),
            });
          }
          return { success: true };
        },
      };
    },
  } as unknown as D1Database;
  return { db, rows, queries };
}

describe("admin login rate limiting", () => {
  it("hashes a normalized login identifier without exposing the IP", async () => {
    const first = await loginIdentifierHash("203.0.113.10", "  Admin ");
    const second = await loginIdentifierHash("203.0.113.10", "admin");

    expect(first).toBe(second);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(first).not.toContain("203.0.113.10");
  });

  it("blocks for fifteen minutes after the fifth failure", async () => {
    const { db } = rateLimitDb();
    const now = new Date("2026-07-30T07:00:00.000Z");

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await expect(recordLoginFailure(db, "hash", now)).resolves.toEqual({
        limited: false,
        retryAfterSeconds: 0,
      });
    }

    await expect(recordLoginFailure(db, "hash", now)).resolves.toEqual({
      limited: true,
      retryAfterSeconds: 900,
    });
    await expect(getLoginLimit(db, "hash", new Date("2026-07-30T07:05:00.000Z"))).resolves.toEqual({
      limited: true,
      retryAfterSeconds: 600,
    });
  });

  it("starts a fresh window after the previous window expires", async () => {
    const { db } = rateLimitDb();
    const initial = new Date("2026-07-30T07:00:00.000Z");
    for (let attempt = 0; attempt < 4; attempt += 1) await recordLoginFailure(db, "hash", initial);

    await expect(recordLoginFailure(db, "hash", new Date("2026-07-30T07:16:00.000Z"))).resolves.toEqual({
      limited: false,
      retryAfterSeconds: 0,
    });
  });

  it("clears failures after a successful login", async () => {
    const { db, rows } = rateLimitDb();
    await recordLoginFailure(db, "hash", new Date("2026-07-30T07:00:00.000Z"));

    await clearLoginFailures(db, "hash");

    expect(rows.has("hash")).toBe(false);
    await expect(getLoginLimit(db, "hash", new Date("2026-07-30T07:01:00.000Z"))).resolves.toEqual({
      limited: false,
      retryAfterSeconds: 0,
    });
  });
});
