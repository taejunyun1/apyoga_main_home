import type { SpaceBookingStatus } from "../../types";

export type AdminBooking = {
  id: string;
  name: string;
  phone: string;
  email: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  guest_count: number;
  purpose: string;
  request_message: string;
  status: SpaceBookingStatus;
};

type BookingAction = "approve" | "reject" | "cancel" | "complete";

type RentalBookingListProps = {
  bookings: AdminBooking[];
  workingId?: string;
  onAction: (bookingId: string, action: BookingAction) => void;
};

const actionLabels: Record<BookingAction, string> = {
  approve: "승인",
  reject: "거절",
  cancel: "취소",
  complete: "완료",
};

function actionsFor(status: SpaceBookingStatus): BookingAction[] {
  if (status === "pending") return ["approve", "reject", "cancel"];
  if (status === "approved") return ["complete", "cancel"];
  return [];
}

export function RentalBookingList({ bookings, workingId, onAction }: RentalBookingListProps) {
  return (
    <section className="admin-booking-list" aria-labelledby="admin-bookings-title">
      <div className="admin-section-heading">
        <p className="rental-eyebrow">RECENT REQUESTS</p>
        <h2 id="admin-bookings-title">대관 신청</h2>
      </div>
      {bookings.length === 0 ? <p className="admin-empty">표시할 대관 신청이 없습니다.</p> : (
        <div className="admin-booking-table" role="table" aria-label="대관 신청 목록">
          {bookings.map((booking) => (
            <article className="admin-booking-row" key={booking.id} role="row">
              <div role="cell">
                <strong>{booking.booking_date}</strong>
                <span>{booking.start_time} — {booking.end_time}</span>
              </div>
              <div role="cell">
                <strong>{booking.name} · {booking.guest_count}명</strong>
                <span>{booking.purpose || "대관 목적 미입력"}</span>
              </div>
              <div role="cell" className="admin-booking-row__contact">
                <span>{booking.email}</span>
                <span>{booking.phone}</span>
              </div>
              <div role="cell" className="admin-booking-row__status">
                <span className={`admin-status admin-status--${booking.status}`}>{booking.status}</span>
                {booking.request_message && <small>{booking.request_message}</small>}
              </div>
              <div className="admin-booking-row__actions" role="cell">
                {actionsFor(booking.status).map((action) => (
                  <button
                    type="button"
                    key={action}
                    disabled={workingId === booking.id}
                    onClick={() => onAction(booking.id, action)}
                  >
                    {actionLabels[action]}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
