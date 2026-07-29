import type { AdminBooking } from "./RentalBookingList";

const headings = ["신청일시", "이용일", "시간대", "상태", "신청자", "연락처", "이메일", "예상 인원", "대관 목적", "요청 사항", "관리자 메모", "반려 사유"];

function cell(value: string | number | null | undefined): string {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function buildBookingsCsv(bookings: AdminBooking[]): string {
  const rows = bookings.map((booking) => [
    booking.created_at, booking.booking_date, `${booking.start_time}–${booking.end_time}`, booking.status,
    booking.name, booking.phone, booking.email, booking.guest_count, booking.purpose, booking.request_message,
    booking.admin_note, booking.rejection_reason,
  ].map(cell).join(","));
  return `\uFEFF${headings.join(",")}\n${rows.join("\n")}`;
}
