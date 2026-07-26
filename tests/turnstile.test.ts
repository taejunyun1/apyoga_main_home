import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyTurnstileToken } from "../src/worker/turnstile";

describe("Turnstile verification", () => {
  afterEach(() => vi.restoreAllMocks());

  it("does not call the network for an empty configured token", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(verifyTurnstileToken("", "server-secret")).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fails closed without a configured server secret", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(verifyTurnstileToken("visitor-token", "")).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("accepts only a successful verification response from Cloudflare", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ success: true }), { status: 200 }));

    await expect(verifyTurnstileToken("visitor-token", "server-secret", "203.0.113.1")).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
