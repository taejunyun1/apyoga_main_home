import { describe, expect, it } from "vitest";
import {
  adminSessionCookie,
  parseAdminCookie,
  verifyAdminCredentials,
} from "../src/worker/admin-auth";

describe("admin authentication", () => {
  it("extracts only the admin session", () => {
    expect(parseAdminCookie("x=1; ap_space_admin=abc")).toBe("abc");
    expect(parseAdminCookie("x=1; session=abc")).toBeUndefined();
  });

  it("accepts the configured email and SHA-256 password hash", async () => {
    const passwordHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("correct horse"));
    const encoded = Array.from(new Uint8Array(passwordHash), (byte) => byte.toString(16).padStart(2, "0")).join("");

    await expect(verifyAdminCredentials("admin@example.com", "correct horse", {
      ADMIN_EMAIL: "admin@example.com",
      ADMIN_PASSWORD_HASH: encoded,
    })).resolves.toBe(true);
    await expect(verifyAdminCredentials("admin@example.com", "incorrect", {
      ADMIN_EMAIL: "admin@example.com",
      ADMIN_PASSWORD_HASH: encoded,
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
});
