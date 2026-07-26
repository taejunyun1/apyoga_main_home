export interface SendEmailInput {
  db: D1Database;
  apiKey: string;
  from: string;
  bookingId: string;
  eventType: string;
  recipient: string;
  subject: string;
  text: string;
  fetcher?: typeof fetch;
}

export interface EmailDeliveryResult {
  status: "sent" | "failed";
  deliveryId: string;
  providerMessageId?: string;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 1000) : String(error).slice(0, 1000);
}

export async function sendEmail(input: SendEmailInput): Promise<EmailDeliveryResult> {
  const deliveryId = crypto.randomUUID();
  try {
    await input.db.prepare(
      "INSERT INTO email_deliveries (id, booking_id, event_type, recipient, status) VALUES (?, ?, ?, ?, 'pending')",
    ).bind(deliveryId, input.bookingId, input.eventType, input.recipient).run();

    const response = await (input.fetcher ?? fetch)("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${input.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: input.from, to: [input.recipient], subject: input.subject, text: input.text }),
    });
    if (!response.ok) throw new Error(`Resend returned ${response.status}`);
    const payload = await response.json() as { id?: unknown };
    const providerMessageId = typeof payload.id === "string" ? payload.id : undefined;
    await input.db.prepare(
      "UPDATE email_deliveries SET status = 'sent', provider_message_id = ?, sent_at = CURRENT_TIMESTAMP WHERE id = ?",
    ).bind(providerMessageId ?? null, deliveryId).run();
    return { status: "sent", deliveryId, providerMessageId };
  } catch (error) {
    try {
      await input.db.prepare(
        "UPDATE email_deliveries SET status = 'failed', error_message = ? WHERE id = ?",
      ).bind(errorText(error), deliveryId).run();
    } catch {
      // A delivery/logging failure must never undo a completed booking mutation.
    }
    return { status: "failed", deliveryId };
  }
}
