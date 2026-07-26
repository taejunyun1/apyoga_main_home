import { getDateAvailability } from "./availability";
import {
  SpaceBookingConflictError,
  SpaceBookingPastDateError,
  SpaceBookingUnavailableError,
  createSpaceBooking,
} from "./space-bookings";
import { parseSpaceBooking } from "./validation";

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

export async function handleApiRequest(request: Request, db: D1Database): Promise<Response | undefined> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/")) return undefined;

  const dateMatch = url.pathname.match(/^\/api\/space\/availability\/(\d{4}-\d{2}-\d{2})$/);
  if (request.method === "GET" && dateMatch) {
    const date = dateMatch[1];
    return json({ date, slots: await getDateAvailability(db, date) });
  }

  if (request.method === "POST" && url.pathname === "/api/space/bookings") {
    try {
      const input = parseSpaceBooking(await request.json());
      const result = await createSpaceBooking(db, input);
      return json(result, 201);
    } catch (error) {
      if (error instanceof SpaceBookingConflictError) return json({ error: error.message }, 409);
      if (error instanceof SpaceBookingUnavailableError) return json({ error: error.message }, 409);
      if (error instanceof SpaceBookingPastDateError) return json({ error: error.message }, 400);
      return json({ error: "입력값을 확인해 주세요." }, 400);
    }
  }

  return json({ error: "Not found" }, 404);
}
