import { describe, expect, it } from "vitest";
import { sendEmail } from "../src/worker/email";

function recordingDb(calls: Array<{ query: string; values: unknown[] }>): D1Database {
  return {
    prepare(query: string) {
      return {
        bind(...values: unknown[]) {
          return {
            async run() {
              calls.push({ query, values });
              return { success: true, meta: { changes: 1 } };
            },
          };
        },
      } as D1PreparedStatement;
    },
  } as unknown as D1Database;
}

describe("sendEmail", () => {
  it("records a failed Resend attempt without throwing", async () => {
    const calls: Array<{ query: string; values: unknown[] }> = [];
    const result = await sendEmail({
      db: recordingDb(calls),
      apiKey: "test-key",
      from: "A.P YOGA <no-reply@example.com>",
      bookingId: "booking-1",
      eventType: "booking_approved",
      recipient: "guest@example.com",
      subject: "Approved",
      text: "Your rental was approved.",
      fetcher: async () => new Response("provider down", { status: 503 }),
    });

    expect(result.status).toBe("failed");
    expect(calls.map((call) => call.query)).toHaveLength(2);
    expect(calls[0].query).toContain("INSERT INTO email_deliveries");
    expect(calls[1].query).toContain("status = 'failed'");
  });

  it("records the Resend provider id after a successful delivery", async () => {
    const calls: Array<{ query: string; values: unknown[] }> = [];
    const result = await sendEmail({
      db: recordingDb(calls), apiKey: "test-key", from: "from@example.com", bookingId: "booking-1",
      eventType: "booking_approved", recipient: "guest@example.com", subject: "Approved", text: "Approved",
      fetcher: async () => Response.json({ id: "resend-123" }, { status: 200 }),
    });

    expect(result).toEqual({ status: "sent", deliveryId: expect.any(String), providerMessageId: "resend-123" });
    expect(calls[1].query).toContain("status = 'sent'");
  });
});
