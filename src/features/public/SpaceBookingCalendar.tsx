import { useEffect, useState } from "react";

type SpaceBookingCalendarProps = {
  selectedDate: string;
  onSelectDate: (date: string) => void;
};

export type CalendarMonth = { year: number; month: number };
type CalendarAvailabilityStatus = "available" | "unavailable";

function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function calendarMonthFromDate(date: string): CalendarMonth {
  const [year, month] = date.split("-").map(Number);
  return { year, month: month - 1 };
}

export function addMonths({ year, month }: CalendarMonth, amount: number): CalendarMonth {
  const date = new Date(year, month + amount, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function calendarAvailabilityEndpoint({ year, month }: CalendarMonth): string {
  return `/api/space/availability?month=${year}-${String(month + 1).padStart(2, "0")}`;
}

function todayKey(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function SpaceBookingCalendar({ selectedDate, onSelectDate }: SpaceBookingCalendarProps) {
  const [viewingMonth, setViewingMonth] = useState(() => calendarMonthFromDate(selectedDate));
  const [availability, setAvailability] = useState<Record<string, CalendarAvailabilityStatus>>({});
  const { year, month } = viewingMonth;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = todayKey();
  const currentMonth = calendarMonthFromDate(today);
  const isCurrentMonth = year === currentMonth.year && month === currentMonth.month;
  const monthLabel = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long" }).format(new Date(year, month, 1));
  const calendarDays = Array.from({ length: firstDay + daysInMonth }, (_, index) => index - firstDay + 1);

  useEffect(() => {
    let active = true;
    setAvailability({});
    void fetch(calendarAvailabilityEndpoint(viewingMonth))
      .then(async (response) => response.ok ? response.json() as Promise<{ dates?: Array<{ date?: unknown; status?: unknown }> }> : { dates: [] })
      .then((data) => {
        if (!active || !Array.isArray(data.dates)) return;
        setAvailability(Object.fromEntries(data.dates.flatMap((entry) => (
          typeof entry.date === "string" && (entry.status === "available" || entry.status === "unavailable")
            ? [[entry.date, entry.status] as const]
            : []
        ))));
      })
      .catch(() => { if (active) setAvailability({}); });
    return () => { active = false; };
  }, [viewingMonth]);

  return (
    <section className="booking-calendar" aria-labelledby="booking-calendar-title">
      <p className="rental-eyebrow">SPACE RENTAL / DATE</p>
      <h1 id="booking-calendar-title">대관 날짜를<br />선택해 주세요.</h1>
      <div className="booking-calendar__month-row">
        <button
          type="button"
          className="booking-calendar__month-button"
          aria-label="이전 달"
          disabled={isCurrentMonth}
          onClick={() => setViewingMonth((value) => addMonths(value, -1))}
        >
          ←
        </button>
        <p className="booking-calendar__month">{monthLabel}</p>
        <button
          type="button"
          className="booking-calendar__month-button"
          aria-label="다음 달"
          onClick={() => setViewingMonth((value) => addMonths(value, 1))}
        >
          →
        </button>
      </div>
      <div className="booking-calendar__weekdays" aria-hidden="true">
        {["일", "월", "화", "수", "목", "금", "토"].map((day) => <span key={day}>{day}</span>)}
      </div>
      <div className="booking-calendar__days" role="grid" aria-label={`${monthLabel} 대관 날짜`}>
        {calendarDays.map((day, index) => {
          if (day < 1) return <span key={`blank-${index}`} aria-hidden="true" />;
          const date = toDateKey(year, month, day);
          const past = date < today;
          const status = past ? undefined : availability[date];
          return (
            <button
              key={date}
              type="button"
              role="gridcell"
              className={[date === selectedDate ? "is-selected" : "", status ? `has-${status}` : ""].filter(Boolean).join(" ") || undefined}
              disabled={past}
              aria-label={`${date} ${past ? "지난 날짜" : status === "available" ? "신청 가능" : status === "unavailable" ? "신청 불가" : "선택"}`}
              aria-pressed={date === selectedDate}
              onClick={() => onSelectDate(date)}
            >
              {day}
              {past && <span className="sr-only">지난 날짜</span>}
              {status && <span className={`booking-calendar__availability-dot is-${status}`} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <p className="booking-calendar__note">오늘 이후의 날짜만 신청할 수 있습니다.</p>
    </section>
  );
}
