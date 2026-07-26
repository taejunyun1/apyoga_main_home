import { expect, it } from "vitest";
import { retryTurnstileLoad, spaceBookingFieldNames, turnstileScriptUrl } from "../src/features/public/SpaceBookingForm";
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

it("loads the official Turnstile script when a site key is configured", () => {
  expect(turnstileScriptUrl).toBe("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
});

it("retries a transient Turnstile script load failure once", async () => {
  let attempts = 0;
  await retryTurnstileLoad(async () => {
    attempts += 1;
    if (attempts === 1) throw new Error("temporary script failure");
  });
  expect(attempts).toBe(2);
});
