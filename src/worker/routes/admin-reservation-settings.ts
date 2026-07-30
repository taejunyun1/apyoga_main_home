import type { Env } from "../env";
import { getReservationSettings, saveReservationSettings } from "../reservation-settings";

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

export async function handleAdminReservationSettingsRequest(request: Request, env: Env): Promise<Response | undefined> {
  const url = new URL(request.url);
  if (url.pathname !== "/api/admin/reservation-settings") return undefined;
  if (request.method === "GET") return json({ settings: await getReservationSettings(env.DB) });
  if (request.method !== "PUT") return json({ error: "Not found" }, 404);
  try {
    const settings = await saveReservationSettings(env.DB, await request.json().catch(() => null));
    await env.DB.prepare(
      "INSERT INTO audit_logs (id, actor_type, action, entity_type, entity_id, details_json) VALUES (?, 'admin', 'reservation_settings_updated', 'reservation_settings', '1', ?)",
    ).bind(crypto.randomUUID(), JSON.stringify(settings)).run();
    return json({ settings });
  } catch (error) {
    if (error instanceof Error && error.message === "Invalid reservation settings") return json({ error: "네이버 예약 주소를 확인해 주세요." }, 400);
    throw error;
  }
}
