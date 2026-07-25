import { describe, expect, it } from "vitest";
import { requiredSecretNames } from "../src/worker/env";

describe("Worker configuration contract", () => {
  it("requires only the new service bindings", () => {
    expect(requiredSecretNames).toEqual([
      "RESEND_API_KEY",
      "ADMIN_EMAIL",
      "ADMIN_PASSWORD_HASH",
      "SESSION_SECRET",
      "TURNSTILE_SECRET_KEY",
    ]);
  });
});
