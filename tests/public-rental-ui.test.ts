import { expect, it } from "vitest";
import { spaceBookingFieldNames } from "../src/features/public/SpaceBookingForm";
import { addMonths, calendarMonthFromDate } from "../src/features/public/SpaceBookingCalendar";

it("collects all rental fields", () => {
  expect(spaceBookingFieldNames).toEqual([
    "name",
    "phone",
    "email",
    "guestCount",
    "purpose",
    "requestMessage",
    "privacyConsent",
    "termsConsent",
    "turnstileToken",
    "website",
  ]);
});

it("moves the calendar into a future month without changing the selected day", () => {
  expect(addMonths(calendarMonthFromDate("2026-07-26"), 1)).toEqual({ year: 2026, month: 7 });
});
