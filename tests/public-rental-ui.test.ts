import { expect, it } from "vitest";
import { spaceBookingFieldNames } from "../src/features/public/SpaceBookingForm";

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
