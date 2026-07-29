import { useEffect, useState } from "react";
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
  admin_note?: string | null;
  rejection_reason?: string | null;
  created_at?: string;
};

export type BookingFilters = { status: "" | SpaceBookingStatus; from: string; to: string };
export const bookingFilterStatuses: BookingFilters["status"][] = ["", "pending", "approved", "rejected", "cancelled", "completed"];
export const emptyBookingFilters: BookingFilters = { status: "", from: "", to: "" };

type BookingAction = "approve" | "reject" | "cancel" | "complete";
type BookingDetail = { adminNote: string; rejectionReason: string };

type RentalBookingListProps = {
  bookings: AdminBooking[];
  workingId?: string;
  onAction: (bookingId: string, action: BookingAction, detail: BookingDetail) => void;
  onSaveDetail: (bookingId: string, detail: BookingDetail) => void;
  filters: BookingFilters;
  onApplyFilters: (filters: BookingFilters) => void;
  onClearFilters: () => void;
  onExport: () => void;
};

const filterLabels: Record<Exclude<BookingFilters["status"], "">, string> = { pending: "대기", approved: "승인", rejected: "반려", cancelled: "취소", completed: "완료" };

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

export function RentalBookingList({ bookings, workingId, onAction, onSaveDetail, filters, onApplyFilters, onClearFilters, onExport }: RentalBookingListProps) {
  const [draft, setDraft] = useState(filters);
  const [expandedId, setExpandedId] = useState<string>();
  const [details, setDetails] = useState<Record<string, BookingDetail>>({});
  useEffect(() => { setDraft(filters); }, [filters]);
  return (
    <section className="admin-booking-list" aria-labelledby="admin-bookings-title">
      <div className="admin-section-heading">
        <p className="rental-eyebrow">RECENT REQUESTS</p>
        <h2 id="admin-bookings-title">대관 신청</h2>
      </div>
      <form className="admin-booking-filters" onSubmit={(event) => { event.preventDefault(); onApplyFilters(draft); }}>
        <label>상태<select value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value as BookingFilters["status"] }))}><option value="">전체</option>{bookingFilterStatuses.map((status) => status ? <option value={status} key={status}>{filterLabels[status]}</option> : null)}</select></label>
        <label>시작일<input type="date" value={draft.from} onChange={(event) => setDraft((current) => ({ ...current, from: event.target.value }))} /></label>
        <label>종료일<input type="date" value={draft.to} onChange={(event) => setDraft((current) => ({ ...current, to: event.target.value }))} /></label>
        <div><button type="submit">적용</button><button type="button" onClick={onClearFilters}>초기화</button><button type="button" disabled={bookings.length === 0} onClick={onExport}>CSV 다운로드</button></div>
      </form>
      {bookings.length === 0 && <p className="admin-booking-export-empty">현재 조건에 내려받을 예약이 없습니다.</p>}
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
                <button type="button" onClick={() => { setExpandedId((id) => id === booking.id ? undefined : booking.id); setDetails((current) => current[booking.id] ? current : { ...current, [booking.id]: { adminNote: booking.admin_note ?? "", rejectionReason: booking.rejection_reason ?? "" } }); }}>상세</button>
                {actionsFor(booking.status).map((action) => (
                  <button
                    type="button"
                    key={action}
                    disabled={workingId === booking.id}
                    onClick={() => onAction(booking.id, action, details[booking.id] ?? { adminNote: booking.admin_note ?? "", rejectionReason: booking.rejection_reason ?? "" })}
                  >
                    {actionLabels[action]}
                  </button>
                ))}
              </div>
              {expandedId === booking.id && <div className="admin-booking-detail" role="cell"><label>내부 메모<textarea value={(details[booking.id] ?? { adminNote: booking.admin_note ?? "", rejectionReason: booking.rejection_reason ?? "" }).adminNote} onChange={(event) => setDetails((current) => ({ ...current, [booking.id]: { ...(current[booking.id] ?? { adminNote: booking.admin_note ?? "", rejectionReason: booking.rejection_reason ?? "" }), adminNote: event.target.value } }))} /></label><label>반려 사유 <small>반려 시 신청자에게 전달됩니다.</small><textarea value={(details[booking.id] ?? { adminNote: booking.admin_note ?? "", rejectionReason: booking.rejection_reason ?? "" }).rejectionReason} onChange={(event) => setDetails((current) => ({ ...current, [booking.id]: { ...(current[booking.id] ?? { adminNote: booking.admin_note ?? "", rejectionReason: booking.rejection_reason ?? "" }), rejectionReason: event.target.value } }))} /></label><button type="button" disabled={workingId === booking.id} onClick={() => onSaveDetail(booking.id, details[booking.id] ?? { adminNote: booking.admin_note ?? "", rejectionReason: booking.rejection_reason ?? "" })}>메모 저장</button></div>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
