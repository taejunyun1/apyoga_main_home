import { describe, expect, it } from "vitest";
import {
  defaultReservationSettings,
  parseReservationSettings,
  reservationUrlFromRecord,
} from "../src/worker/reservation-settings";

describe("reservation settings", () => {
  it("uses the current Naver booking page by default", () => {
    expect(defaultReservationSettings.naverReservationUrl).toBe("https://pcmap.place.naver.com/place/1046628757/ticket?entry=bmp");
  });

  it("accepts a secure Naver booking URL", () => {
    expect(parseReservationSettings({ naverReservationUrl: "https://booking.naver.com/booking/12/bizes/34" })).toEqual({
      naverReservationUrl: "https://booking.naver.com/booking/12/bizes/34",
    });
  });

  it.each([
    "http://booking.naver.com/booking/12",
    "https://example.com/booking",
    "not-a-url",
  ])("rejects an unsupported booking URL", (naverReservationUrl) => {
    expect(() => parseReservationSettings({ naverReservationUrl })).toThrow("Invalid reservation settings");
  });

  it("falls back safely when the database row is missing", () => {
    expect(reservationUrlFromRecord(null)).toBe(defaultReservationSettings.naverReservationUrl);
  });
});
