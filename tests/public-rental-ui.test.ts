import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import {
  getTurnstileStatusMessage,
  isTurnstileSubmissionReady,
  retryTurnstileLoad,
  spaceBookingFieldNames,
  turnstileRenderOptions,
  turnstileScriptUrl,
} from "../src/features/public/SpaceBookingForm";
import { addMonths, calendarAvailabilityEndpoint, calendarMonthFromDate } from "../src/features/public/SpaceBookingCalendar";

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

it("requests one monthly availability summary for the calendar markers", () => {
  expect(calendarAvailabilityEndpoint({ year: 2026, month: 7 })).toBe("/api/space/availability?month=2026-08");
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

it("waits for an issued Turnstile token before allowing a booking submission", () => {
  expect(isTurnstileSubmissionReady("site-key", "")).toBe(false);
  expect(isTurnstileSubmissionReady("site-key", "visitor-token")).toBe(true);
});

it("tells visitors to refresh when the security check cannot load", () => {
  expect(getTurnstileStatusMessage("error"))
    .toBe("보안 확인을 불러오지 못했습니다. 페이지를 새로고침해 주세요.");
});

it("places the security check at the top of the booking form", () => {
  const component = readFileSync("src/features/public/SpaceBookingForm.tsx", "utf8");
  const securityCheck = component.indexOf("<div className={`turnstile-placeholder");
  const bookingSummary = component.indexOf('<div className="space-booking-form__summary">');

  expect(securityCheck).toBeGreaterThan(-1);
  expect(securityCheck).toBeLessThan(bookingSummary);
});

it("keeps the managed Turnstile widget visibly available in the rental form", () => {
  expect(turnstileRenderOptions).toMatchObject({
    action: "turnstile-spin-v1",
    appearance: "always",
    size: "flexible",
    theme: "light",
    retry: "auto",
    "retry-interval": 1_500,
    "refresh-expired": "auto",
    "refresh-timeout": "auto",
  });
});
