import { useEffect, useMemo, useState } from "react";
import type { SpaceBookingStatus } from "../../types";
import { paginateBookings, shiftMonth, sortBookingsForReview } from "./rental-booking-view";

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

export type BookingFilters = { status: "" | SpaceBookingStatus };
export const bookingFilterStatuses: BookingFilters["status"][] = ["", "pending", "approved", "rejected", "cancelled", "completed"];
export const emptyBookingFilters: BookingFilters = { status: "" };

type BookingAction = "approve" | "reject" | "cancel" | "complete";
type BookingDetail = { adminNote: string; rejectionReason: string };

type RentalBookingListProps = {
  bookings: AdminBooking[];
  selectedMonth: string;
  workingId?: string;
  onAction: (bookingId: string, action: BookingAction, detail: BookingDetail) => void;
  onSaveDetail: (bookingId: string, detail: BookingDetail) => void;
  filters: BookingFilters;
  onApplyFilters: (filters: BookingFilters) => void;
  onChangeMonth: (month: string) => void;
  onExport: () => void;
};

const filterLabels: Record<Exclude<BookingFilters["status"], "">, string> = {
  pending: "대기",
  approved: "승인",
  rejected: "반려",
  cancelled: "취소",
  completed: "완료",
};

const statusLabels: Record<SpaceBookingStatus, string> = {
  pending: "확인 필요",
  approved: "승인",
  rejected: "반려",
  cancelled: "취소",
  completed: "완료",
};

const actionLabels: Record<BookingAction, string> = {
  approve: "승인",
  reject: "거절",
  cancel: "취소",
  complete: "완료",
};

const weekdayLabels = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const monthEnglishLabels = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];

function actionsFor(status: SpaceBookingStatus): BookingAction[] {
  if (status === "pending") return ["reject", "approve", "cancel"];
  if (status === "approved") return ["complete", "cancel"];
  return [];
}

function detailFor(booking: AdminBooking): BookingDetail {
  return { adminNote: booking.admin_note ?? "", rejectionReason: booking.rejection_reason ?? "" };
}

function monthLabel(month: string): { korean: string; english: string } {
  const [year, monthNumber] = month.split("-").map(Number);
  return {
    korean: `${year}년 ${monthNumber}월`,
    english: `${monthEnglishLabels[monthNumber - 1]} ${year}`,
  };
}

function bookingDateLabel(date: string): { day: string; weekday: string } {
  const [year, month, day] = date.split("-").map(Number);
  return {
    day: String(day).padStart(2, "0"),
    weekday: weekdayLabels[new Date(Date.UTC(year, month - 1, day)).getUTCDay()],
  };
}

function createdAtLabel(createdAt?: string): string {
  if (!createdAt) return "접수 시각 미기록";
  const normalized = createdAt.replace("T", " ").replace(/:\d{2}(?:\.\d+)?Z?$/, "");
  return `접수 ${normalized}`;
}

export function RentalBookingList({
  bookings,
  selectedMonth,
  workingId,
  onAction,
  onSaveDetail,
  filters,
  onApplyFilters,
  onChangeMonth,
  onExport,
}: RentalBookingListProps) {
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string>();
  const [details, setDetails] = useState<Record<string, BookingDetail>>({});
  const sortedBookings = useMemo(() => sortBookingsForReview(bookings), [bookings]);
  const pagination = useMemo(() => paginateBookings(sortedBookings, page), [page, sortedBookings]);
  const selectedMonthLabel = monthLabel(selectedMonth);
  const summary = useMemo(() => ({
    total: bookings.length,
    pending: bookings.filter((booking) => booking.status === "pending").length,
    approved: bookings.filter((booking) => booking.status === "approved").length,
  }), [bookings]);

  useEffect(() => {
    setPage(1);
    setExpandedId(undefined);
  }, [selectedMonth, filters.status]);

  useEffect(() => {
    if (page !== pagination.page) setPage(pagination.page);
  }, [page, pagination.page]);

  function toggleDetail(booking: AdminBooking) {
    setExpandedId((id) => id === booking.id ? undefined : booking.id);
    setDetails((current) => current[booking.id] ? current : { ...current, [booking.id]: detailFor(booking) });
  }

  return (
    <section className="admin-booking-list" aria-labelledby="admin-bookings-title">
      <div className="admin-section-heading admin-section-heading--bookings">
        <div>
          <p className="rental-eyebrow">REQUEST QUEUE</p>
          <h2 id="admin-bookings-title">대관 신청</h2>
        </div>
        <dl className="admin-booking-summary" aria-label="선택 월 신청 요약">
          <div><dt>전체</dt><dd>{summary.total}</dd></div>
          <div><dt>확인 필요</dt><dd>{summary.pending}</dd></div>
          <div><dt>승인</dt><dd>{summary.approved}</dd></div>
        </dl>
      </div>

      <div className="admin-booking-month-nav">
        <button type="button" aria-label="이전 달" onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}>←</button>
        <div aria-live="polite">
          <strong>{selectedMonthLabel.korean}</strong>
          <span>{selectedMonthLabel.english}</span>
        </div>
        <button type="button" aria-label="다음 달" onClick={() => onChangeMonth(shiftMonth(selectedMonth, 1))}>→</button>
      </div>

      <div className="admin-booking-toolbar">
        <label>
          상태
          <select
            value={filters.status}
            onChange={(event) => onApplyFilters({ status: event.target.value as BookingFilters["status"] })}
          >
            <option value="">전체</option>
            {bookingFilterStatuses.map((status) => status ? <option value={status} key={status}>{filterLabels[status]}</option> : null)}
          </select>
        </label>
        <button type="button" disabled={bookings.length === 0} onClick={onExport}>CSV 내려받기</button>
      </div>

      {bookings.length === 0 ? (
        <p className="admin-empty">{selectedMonthLabel.korean}에는 표시할 대관 신청이 없습니다.</p>
      ) : (
        <>
          <div className="admin-booking-cards" aria-label="대관 신청 목록">
            {pagination.items.map((booking) => {
              const date = bookingDateLabel(booking.booking_date);
              const bookingDetail = details[booking.id] ?? detailFor(booking);
              return (
                <article className={`admin-booking-card admin-booking-card--${booking.status}`} key={booking.id}>
                  <div className="admin-booking-card__date">
                    <span>{date.weekday}</span>
                    <strong>{date.day}</strong>
                    <span>{booking.start_time}—{booking.end_time}</span>
                  </div>
                  <div className="admin-booking-card__main">
                    <h3>{booking.name} · {booking.guest_count}명</h3>
                    <div><span>대관 목적</span><p>{booking.purpose || "대관 목적 미입력"}</p></div>
                    <div className="admin-booking-card__contact"><span>연락처</span><p>{booking.phone}<br />{booking.email}</p></div>
                    <div><span>요청 사항</span><p>{booking.request_message || "요청 사항 없음"}</p></div>
                    <div><span>접수</span><p>{createdAtLabel(booking.created_at)}</p></div>
                  </div>
                  <div className="admin-booking-card__decision">
                    <span className={`admin-status admin-status--${booking.status}`}>{statusLabels[booking.status]}</span>
                    <div className="admin-booking-card__actions">
                      {actionsFor(booking.status).map((action) => (
                        <button
                          className={action === "approve" ? "is-primary" : undefined}
                          type="button"
                          key={action}
                          disabled={workingId === booking.id}
                          onClick={() => onAction(booking.id, action, bookingDetail)}
                        >
                          {actionLabels[action]}
                        </button>
                      ))}
                    </div>
                    <button className="admin-booking-card__detail-toggle" type="button" onClick={() => toggleDetail(booking)}>
                      {expandedId === booking.id ? "상세 닫기 −" : "메모 및 상세 보기 ↗"}
                    </button>
                  </div>
                  {expandedId === booking.id && (
                    <div className="admin-booking-detail">
                      <label>
                        내부 메모
                        <textarea
                          value={bookingDetail.adminNote}
                          onChange={(event) => setDetails((current) => ({
                            ...current,
                            [booking.id]: { ...bookingDetail, adminNote: event.target.value },
                          }))}
                        />
                      </label>
                      <label>
                        반려 사유 <small>반려 시 신청자에게 전달됩니다.</small>
                        <textarea
                          value={bookingDetail.rejectionReason}
                          onChange={(event) => setDetails((current) => ({
                            ...current,
                            [booking.id]: { ...bookingDetail, rejectionReason: event.target.value },
                          }))}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={workingId === booking.id}
                        onClick={() => onSaveDetail(booking.id, bookingDetail)}
                      >
                        메모 저장
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {pagination.pageCount > 1 && (
            <nav className="admin-booking-pagination" aria-label="선택 월 신청 페이지">
              <button type="button" disabled={pagination.page === 1} onClick={() => setPage((current) => current - 1)}>← 이전 3건</button>
              <span>{pagination.page} / {pagination.pageCount}</span>
              <button type="button" disabled={pagination.page === pagination.pageCount} onClick={() => setPage((current) => current + 1)}>다음 3건 →</button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
