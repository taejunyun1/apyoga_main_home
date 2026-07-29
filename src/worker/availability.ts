import type { SpaceAvailabilitySlot } from "../types";

export type CalendarDateAvailability = {
  date: string;
  status: "available" | "unavailable";
};

interface AvailabilityRow {
  id: string;
  label: string;
  start_time: string;
  end_time: string;
  is_active: number;
  display_order: number;
  booked: number;
  blocked: number;
}

const availabilitySql = `
  SELECT
    s.id, s.label, s.start_time, s.end_time, s.is_active, s.display_order,
    EXISTS(
      SELECT 1 FROM space_bookings AS b
      WHERE b.booking_date = ?
        AND b.time_slot_id = s.id
        AND b.status IN ('pending', 'approved')
    ) AS booked,
    EXISTS(
      SELECT 1 FROM space_blocked_slots AS block
      WHERE block.booking_date = ?
        AND (block.time_slot_id IS NULL OR block.time_slot_id = s.id)
    ) AS blocked
  FROM space_time_slots AS s
  ORDER BY s.display_order, s.id
`;

export async function getDateAvailability(db: D1Database, date: string): Promise<SpaceAvailabilitySlot[]> {
  const result = await db.prepare(availabilitySql).bind(date, date).all<AvailabilityRow>();

  return result.results.map((row) => {
    const slot = {
      id: row.id,
      label: row.label,
      startTime: row.start_time,
      endTime: row.end_time,
      isActive: row.is_active === 1,
      displayOrder: row.display_order,
    };

    if (!slot.isActive) return { ...slot, available: false, reason: "inactive" };
    if (row.blocked === 1) return { ...slot, available: false, reason: "blocked" };
    if (row.booked === 1) return { ...slot, available: false, reason: "booked" };
    return { ...slot, available: true };
  });
}

export async function getMonthAvailability(db: D1Database, month: string): Promise<CalendarDateAvailability[]> {
  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const dates = Array.from({ length: daysInMonth }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`);
  const availability = await Promise.all(dates.map(async (date) => ({
    date,
    slots: await getDateAvailability(db, date),
  })));

  return availability.map(({ date, slots }) => ({
    date,
    status: slots.some((slot) => slot.available) ? "available" : "unavailable",
  }));
}
