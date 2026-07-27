import { describe, expect, it } from "vitest";
import { requiredSecretNames } from "../src/worker/env";

describe("Worker configuration contract", () => {
  it("requires only the new service bindings", () => {
    expect(requiredSecretNames).toEqual([
      "RESEND_API_KEY",
      "ADMIN_USERNAME",
      "ADMIN_PASSWORD",
      "TURNSTILE_SECRET_KEY",
      "OPENAI_API_KEY",
    ]);
  });
});
