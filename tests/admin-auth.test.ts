import { describe, expect, it } from "vitest";
import {
  adminSessionCookie,
  hashAdminPassword,
  parseAdminCookie,
  verifyAdminCredentials,
} from "../src/worker/admin-auth";

describe("admin authentication", () => {
  it("extracts only the admin session", () => {
    expect(parseAdminCookie("x=1; ap_space_admin=abc")).toBe("abc");
    expect(parseAdminCookie("x=1; session=abc")).toBeUndefined();
  });

  it("accepts only the configured single username and password hash", async () => {
    const ADMIN_PASSWORD_HASH = await hashAdminPassword("correct horse");
    await expect(verifyAdminCredentials("admin", "correct horse", {
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD_HASH,
    })).resolves.toBe(true);
    await expect(verifyAdminCredentials("admin", "incorrect", {
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD_HASH,
    })).resolves.toBe(false);
    await expect(verifyAdminCredentials("other", "correct horse", {
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD_HASH,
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
