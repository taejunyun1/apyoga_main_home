import type { AdminBooking } from "./RentalBookingList";

const statusPriority: Record<AdminBooking["status"], number> = {
  pending: 0,
  approved: 1,
  rejected: 2,
  cancelled: 3,
  completed: 4,
};

function parseMonth(month: string): { year: number; monthIndex: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) throw new Error("Invalid month");
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) throw new Error("Invalid month");
  return { year, monthIndex };
}

function formatMonth(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

export function monthKey(date: Date): string {
  return formatMonth(date.getFullYear(), date.getMonth());
}

export function shiftMonth(month: string, offset: number): string {
  const { year, monthIndex } = parseMonth(month);
  const shifted = new Date(Date.UTC(year, monthIndex + offset, 1));
  return formatMonth(shifted.getUTCFullYear(), shifted.getUTCMonth());
}

export function monthDateRange(month: string): { from: string; to: string } {
  const { year, monthIndex } = parseMonth(month);
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  return {
    from: `${month}-01`,
    to: `${month}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function sortBookingsForReview(bookings: AdminBooking[]): AdminBooking[] {
  return [...bookings].sort((left, right) => {
    const statusDifference = statusPriority[left.status] - statusPriority[right.status];
    if (statusDifference !== 0) return statusDifference;
    return `${left.booking_date}T${left.start_time}`.localeCompare(`${right.booking_date}T${right.start_time}`);
  });
}

export function paginateBookings(
  bookings: AdminBooking[],
  requestedPage: number,
  pageSize = 3,
): { items: AdminBooking[]; page: number; pageCount: number } {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const pageCount = Math.max(1, Math.ceil(bookings.length / safePageSize));
  const page = Math.min(pageCount, Math.max(1, Math.floor(requestedPage)));
  const start = (page - 1) * safePageSize;
  return { items: bookings.slice(start, start + safePageSize), page, pageCount };
}
