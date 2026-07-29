import { expect, it } from "vitest";
import { bookingFilterStatuses } from "../src/features/admin/RentalBookingList";

it("offers every operational booking status as a filter", () => {
  expect(bookingFilterStatuses).toEqual(["", "pending", "approved", "rejected", "cancelled", "completed"]);
});
