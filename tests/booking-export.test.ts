import { expect, it } from "vitest";
import { buildBookingsCsv } from "../src/features/admin/booking-export";

it("escapes commas and newlines and prepends a UTF-8 BOM", () => {
  const csv = buildBookingsCsv([{
    id: "b1", name: "홍길동", phone: "010-0000-0000", email: "guest@example.com",
    booking_date: "2026-08-10", start_time: "10:00", end_time: "12:00", guest_count: 5,
    purpose: "워크숍, 촬영", request_message: "첫 줄\n둘째 줄", status: "pending", created_at: "2026-08-01 10:00:00",
  }]);

  expect(csv.startsWith("\uFEFF신청일시,이용일")).toBe(true);
  expect(csv).toContain('"워크숍, 촬영"');
  expect(csv).toContain('"첫 줄\n둘째 줄"');
});
