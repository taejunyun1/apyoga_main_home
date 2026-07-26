import type { SpaceBookingInput } from "../types";

type UnknownRecord = Record<string, unknown>;

function inputError(message: string): never {
  throw new Error(message);
}

function requireString(input: UnknownRecord, field: string): string {
  const value = input[field];
  if (typeof value !== "string") inputError(`Invalid ${field}`);
  return value.trim();
}

function requireLength(value: string, field: string, minimum: number, maximum: number): void {
  if (value.length < minimum || value.length > maximum) inputError(`Invalid ${field}`);
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function seoulCalendarDate(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function isPastSeoulBookingDate(bookingDate: string, now = new Date()): boolean {
  return bookingDate < seoulCalendarDate(now);
}

export function parseSpaceBooking(value: unknown): SpaceBookingInput {
  if (value === null || typeof value !== "object" || Array.isArray(value)) inputError("Invalid booking");
  const input = value as UnknownRecord;
  const name = requireString(input, "name");
  const phone = requireString(input, "phone");
  const email = requireString(input, "email");
  const bookingDate = requireString(input, "bookingDate");
  const timeSlotId = requireString(input, "timeSlotId");
  const purpose = requireString(input, "purpose");
  const requestMessage = input.requestMessage === undefined ? "" : requireString(input, "requestMessage");

  requireLength(name, "name", 2, 80);
  requireLength(phone, "phone", 8, 24);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) inputError("Invalid email");
  if (!isCalendarDate(bookingDate)) inputError("Invalid bookingDate");
  if (isPastSeoulBookingDate(bookingDate)) inputError("Invalid bookingDate");
  requireLength(timeSlotId, "timeSlotId", 1, 80);
  requireLength(purpose, "purpose", 2, 240);
  if (requestMessage.length > 2000) inputError("Invalid requestMessage");

  const guestCount = input.guestCount;
  if (typeof guestCount !== "number" || !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 100) {
    inputError("Invalid guestCount");
  }
  if (input.privacyConsent !== true || input.termsConsent !== true) inputError("Consent is required");
  if (input.website !== "") inputError("Invalid website");

  return {
    name,
    phone,
    email,
    bookingDate,
    timeSlotId,
    guestCount,
    purpose,
    requestMessage,
    privacyConsent: true,
    termsConsent: true,
    website: "",
    status: "pending",
  };
}
