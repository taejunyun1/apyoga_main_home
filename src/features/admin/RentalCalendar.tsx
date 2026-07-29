import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SpaceTimeSlot } from "../../types";
import type { AdminBooking } from "./RentalBookingList";
import type { AdminSaveRegistration, AdminSaveSection } from "./admin-save-registry";

export const rentalCalendarSaveSection = "timeSlots" as const;

export type AdminBlockedSlot = {
  id: string;
  booking_date: string;
  time_slot_id: string | null;
  reason?: string | null;
};

type RentalCalendarProps = {
  bookings: AdminBooking[];
  blocks: AdminBlockedSlot[];
  slots: SpaceTimeSlot[];
  onBlock: (bookingDate: string, timeSlotId: string | null, reason: string) => Promise<void>;
  onDeleteBlock: (blockId: string) => Promise<void>;
  onSaveSlot: (slot: SpaceTimeSlot) => Promise<void>;
  onRefresh: () => Promise<void>;
  onRegisterSave: (section: AdminSaveSection, registration: AdminSaveRegistration) => void;
};

function seoulToday(): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

function dateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function sameSlot(left: SpaceTimeSlot, right: SpaceTimeSlot): boolean {
  return left.label === right.label && left.startTime === right.startTime && left.endTime === right.endTime && left.isActive === right.isActive && left.displayOrder === right.displayOrder;
}

export function RentalCalendar({ bookings, blocks, slots, onBlock, onDeleteBlock, onSaveSlot, onRefresh, onRegisterSave }: RentalCalendarProps) {
  const [today] = useState(seoulToday);
  const [{ year, month }, setMonth] = useState(() => {
    const [initialYear, initialMonth] = today.split("-").map(Number);
    return { year: initialYear, month: initialMonth - 1 };
  });
  const [selectedDate, setSelectedDate] = useState(today);
  const [blockSlotId, setBlockSlotId] = useState("");
  const [reason, setReason] = useState("");
  const [working, setWorking] = useState(false);
  const [slotDrafts, setSlotDrafts] = useState(slots);
  const [slotBaseline, setSlotBaseline] = useState(slots);
  const [savingSlots, setSavingSlots] = useState(false);
  const previousSlots = useRef(slots);
  const firstDay = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const daysWithSpace = Array.from({ length: firstDay + days }, (_, index) => index - firstDay + 1);
  const monthLabel = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long" }).format(new Date(year, month, 1));
  const bookingDates = useMemo(() => new Set(bookings.filter((booking) => booking.status === "pending" || booking.status === "approved").map((booking) => booking.booking_date)), [bookings]);
  const selectedBlocks = blocks.filter((block) => block.booking_date === selectedDate);
  const slotsDirty = slotDrafts.length !== slotBaseline.length || slotDrafts.some((slot) => !slotBaseline.some((saved) => saved.id === slot.id && sameSlot(slot, saved)));

  useEffect(() => {
    if (previousSlots.current === slots) return;
    previousSlots.current = slots;
    if (!slotsDirty) { setSlotBaseline(slots); setSlotDrafts(slots); }
  }, [slots, slotsDirty]);

  const saveSlotsSection = useCallback(async () => {
    if (!slotsDirty) return;
    setSavingSlots(true);
    try {
      for (const slot of slotDrafts) {
        const saved = slotBaseline.find((item) => item.id === slot.id);
        if (saved && !sameSlot(slot, saved)) await onSaveSlot(slot);
      }
      setSlotBaseline(slotDrafts);
      await onRefresh();
    } finally { setSavingSlots(false); }
  }, [onRefresh, onSaveSlot, slotBaseline, slotDrafts, slotsDirty]);

  useEffect(() => { onRegisterSave(rentalCalendarSaveSection, { dirty: slotsDirty, save: saveSlotsSection }); }, [onRegisterSave, saveSlotsSection, slotsDirty]);

  async function addBlock() {
    setWorking(true);
    try {
      await onBlock(selectedDate, blockSlotId || null, reason);
      setReason("");
      setBlockSlotId("");
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="admin-calendar" aria-labelledby="admin-calendar-title">
      <div className="admin-section-heading">
        <p className="rental-eyebrow">CALENDAR &amp; AVAILABILITY</p>
        <h2 id="admin-calendar-title">대관 캘린더</h2>
      </div>
      <div className="admin-calendar__body">
        <div className="admin-calendar__month">
          <div className="admin-calendar__nav">
            <button type="button" onClick={() => setMonth((value) => value.month === 0 ? { year: value.year - 1, month: 11 } : { ...value, month: value.month - 1 })}>←</button>
            <p>{monthLabel}</p>
            <button type="button" onClick={() => setMonth((value) => value.month === 11 ? { year: value.year + 1, month: 0 } : { ...value, month: value.month + 1 })}>→</button>
          </div>
          <div className="admin-calendar__grid" role="grid" aria-label={monthLabel}>
            {["일", "월", "화", "수", "목", "금", "토"].map((day) => <span key={day}>{day}</span>)}
            {daysWithSpace.map((day, index) => {
              if (day < 1) return <span key={`empty-${index}`} />;
              const date = dateKey(year, month, day);
              const hasBlock = blocks.some((block) => block.booking_date === date);
              const hasBooking = bookingDates.has(date);
              return <button key={date} type="button" className={date === selectedDate ? "is-selected" : undefined} onClick={() => setSelectedDate(date)}>{day}{(hasBlock || hasBooking) && <i aria-label={hasBlock ? "차단됨" : "신청 있음"} />}</button>;
            })}
          </div>
        </div>
        <div className="admin-calendar__controls">
          <p className="admin-calendar__selected">{selectedDate}</p>
          <label>차단 시간
            <select value={blockSlotId} onChange={(event) => setBlockSlotId(event.target.value)}>
              <option value="">하루 전체</option>
              {slots.map((slot) => <option value={slot.id} key={slot.id}>{slot.label} · {slot.startTime}—{slot.endTime}</option>)}
            </select>
          </label>
          <label>사유 (선택)
            <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="운영상 사용 불가" maxLength={2000} />
          </label>
          <button className="admin-primary-button" type="button" disabled={working || selectedDate < today} onClick={addBlock}>차단 추가 <span>↗</span></button>
          <div className="admin-block-list">
            {selectedBlocks.length === 0 ? <p>이 날짜에는 차단된 시간이 없습니다.</p> : selectedBlocks.map((block) => (
              <div key={block.id}><span>{block.time_slot_id ?? "하루 전체"}{block.reason ? ` · ${block.reason}` : ""}</span><button type="button" disabled={working} onClick={() => void onDeleteBlock(block.id)}>해제</button></div>
            ))}
          </div>
        </div>
      </div>
      <div className="admin-slot-editor">
        <div className="admin-slot-editor__heading"><p className="rental-eyebrow">TIME SLOTS</p><div><span>{slotsDirty ? "저장 대기" : `${slotDrafts.length}개 시간대`}</span><button type="button" disabled={!slotsDirty || savingSlots} onClick={() => void saveSlotsSection().catch(() => undefined)}>{savingSlots ? "저장 중…" : "시간대 저장"}</button></div></div>
        {slotDrafts.map((slot) => <SlotEditor key={slot.id} slot={slot} onChange={(next) => setSlotDrafts((current) => current.map((draft) => draft.id === next.id ? next : draft))} />)}
      </div>
    </section>
  );
}

function SlotEditor({ slot, onChange }: { slot: SpaceTimeSlot; onChange: (slot: SpaceTimeSlot) => void }) {
  return <div className="admin-slot-editor__row">
    <input aria-label={`${slot.label} 이름`} value={slot.label} onChange={(event) => onChange({ ...slot, label: event.target.value })} />
    <input aria-label={`${slot.label} 시작`} type="time" value={slot.startTime} onChange={(event) => onChange({ ...slot, startTime: event.target.value })} />
    <input aria-label={`${slot.label} 종료`} type="time" value={slot.endTime} onChange={(event) => onChange({ ...slot, endTime: event.target.value })} />
    <label><input type="checkbox" checked={slot.isActive} onChange={(event) => onChange({ ...slot, isActive: event.target.checked })} />운영</label>
  </div>;
}

export function syncSlotDraft(_currentDraft: SpaceTimeSlot, refreshedSlot: SpaceTimeSlot): SpaceTimeSlot {
  return refreshedSlot;
}
