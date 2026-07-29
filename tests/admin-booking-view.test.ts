import { describe, expect, it } from "vitest";
import type { AdminBooking } from "../src/features/admin/RentalBookingList";
import {
  monthDateRange,
  monthKey,
  paginateBookings,
  shiftMonth,
  sortBookingsForReview,
} from "../src/features/admin/rental-booking-view";

function booking(id: string, status: AdminBooking["status"], bookingDate: string, startTime = "09:00"): AdminBooking {
  return {
    id,
    status,
    booking_date: bookingDate,
    start_time: startTime,
    end_time: "12:00",
    name: id,
    phone: "010-0000-0000",
    email: `${id}@example.com`,
    guest_count: 1,
    purpose: "",
    request_message: "",
  };
}

describe("admin rental booking month view", () => {
  it("formats the current month and moves cleanly across year boundaries", () => {
    expect(monthKey(new Date(2026, 6, 29))).toBe("2026-07");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });

  it("calculates the inclusive first and last date for the selected month", () => {
    expect(monthDateRange("2026-02")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(monthDateRange("2028-02")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });

  it("sorts review work by operational status, then booking date and time", () => {
    const sorted = sortBookingsForReview([
      booking("completed", "completed", "2026-07-01"),
      booking("late-pending", "pending", "2026-07-20", "13:00"),
      booking("approved", "approved", "2026-07-02"),
      booking("early-pending", "pending", "2026-07-20", "09:00"),
      booking("cancelled", "cancelled", "2026-07-03"),
      booking("rejected", "rejected", "2026-07-04"),
    ]);

    expect(sorted.map((item) => item.id)).toEqual([
      "early-pending",
      "late-pending",
      "approved",
      "rejected",
      "cancelled",
      "completed",
    ]);
  });

  it("shows three bookings per page and clamps an invalid page to the last valid page", () => {
    const bookings = [
      booking("one", "pending", "2026-07-01"),
      booking("two", "pending", "2026-07-02"),
      booking("three", "pending", "2026-07-03"),
      booking("four", "pending", "2026-07-04"),
    ];

    expect(paginateBookings(bookings, 2)).toMatchObject({
      page: 2,
      pageCount: 2,
      items: [bookings[3]],
    });
    expect(paginateBookings(bookings.slice(0, 2), 9)).toMatchObject({
      page: 1,
      pageCount: 1,
      items: bookings.slice(0, 2),
    });
    expect(paginateBookings([], 2)).toEqual({ items: [], page: 1, pageCount: 1 });
  });
});
