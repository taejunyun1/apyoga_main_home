import type { SpaceBookingInput, SpaceBookingStatus } from "../types";
import { getDateAvailability } from "./availability";
import { isPastSeoulBookingDate } from "./validation";

export const activeSpaceBookingStatuses: SpaceBookingStatus[] = ["pending", "approved"];

export class SpaceBookingConflictError extends Error {
  constructor() {
    super("이미 신청된 시간대입니다.");
  }
}

export class SpaceBookingUnavailableError extends Error {
  constructor() {
    super("선택한 시간대를 신청할 수 없습니다.");
  }
}

export class SpaceBookingPastDateError extends Error {
  constructor() {
    super("지난 날짜에는 예약할 수 없습니다.");
  }
}

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Error && /unique constraint/i.test(error.message);
}

export async function createSpaceBooking(
  db: D1Database,
  input: SpaceBookingInput,
): Promise<{ bookingId: string; status: "pending"; startTime: string; endTime: string }> {
  if (isPastSeoulBookingDate(input.bookingDate)) throw new SpaceBookingPastDateError();
  const slots = await getDateAvailability(db, input.bookingDate);
  const selectedSlot = slots.find((slot) => slot.id === input.timeSlotId);
  if (!selectedSlot || !selectedSlot.available) throw new SpaceBookingUnavailableError();

  const bookingId = crypto.randomUUID();
  try {
    await db
      .prepare(
        `INSERT INTO space_bookings (
          id, name, phone, email, booking_date, time_slot_id, start_time, end_time,
          guest_count, purpose, request_message, privacy_consent, terms_consent, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)` ,
      )
      .bind(
        bookingId,
        input.name,
        input.phone,
        input.email,
        input.bookingDate,
        input.timeSlotId,
        selectedSlot.startTime,
        selectedSlot.endTime,
        input.guestCount,
        input.purpose,
        input.requestMessage,
        1,
        1,
        input.status,
      )
      .run();
  } catch (error) {
    if (isUniqueConstraintError(error)) throw new SpaceBookingConflictError();
    throw error;
  }

  return { bookingId, status: "pending", startTime: selectedSlot.startTime, endTime: selectedSlot.endTime };
}
