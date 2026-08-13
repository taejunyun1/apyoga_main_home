import { describe, expect, it } from "vitest";
import { isPastSeoulBookingDate, parseSpaceBooking } from "../src/worker/validation";

const validBooking = {
  name: " 김요가 ",
  phone: "010-1234-5678",
  email: "guest@example.com",
  bookingDate: "2099-08-10",
  timeSlotId: "morning",
  guestCount: 4,
  purpose: "워크숍",
  requestMessage: "",
  privacyConsent: true,
  termsConsent: true,
  website: "",
};

describe("parseSpaceBooking", () => {
  it("accepts and normalizes a valid rental inquiry", () => {
    expect(parseSpaceBooking(validBooking)).toMatchObject({
      name: "김요가",
      bookingDate: "2099-08-10",
      timeSlotId: "morning",
      status: "pending",
    });
  });

  it("rejects invalid consent and a honeypot value", () => {
    expect(() =>
      parseSpaceBooking({
        name: "김",
        phone: "x",
        email: "bad",
        bookingDate: "",
        timeSlotId: "",
        guestCount: 0,
        purpose: "",
        privacyConsent: false,
        termsConsent: false,
        website: "bot",
      }),
    ).toThrow();
  });

  it("rejects dates before the current Asia/Seoul calendar date", () => {
    expect(() =>
      parseSpaceBooking({ ...validBooking, bookingDate: "2026-07-25" }),
    ).toThrow("Invalid bookingDate");
  });

  it("uses the Asia/Seoul date across a UTC day boundary", () => {
    const lateUtcPreviousDay = new Date("2026-07-25T15:30:00.000Z");

    expect(isPastSeoulBookingDate("2026-07-25", lateUtcPreviousDay)).toBe(true);
    expect(isPastSeoulBookingDate("2026-07-26", lateUtcPreviousDay)).toBe(false);
  });
});
