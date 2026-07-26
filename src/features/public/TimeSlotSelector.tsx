import type { SpaceAvailabilitySlot } from "../../types";

type TimeSlotSelectorProps = {
  slots: SpaceAvailabilitySlot[];
  selectedSlotId: string;
  onSelectSlot: (slotId: string) => void;
  isLoading: boolean;
  error?: string;
};

const reasonText = {
  booked: "신청 마감",
  blocked: "운영상 사용 불가",
  inactive: "현재 운영하지 않는 시간",
} as const;

export function TimeSlotSelector({ slots, selectedSlotId, onSelectSlot, isLoading, error }: TimeSlotSelectorProps) {
  return (
    <section className="time-slot-selector" aria-labelledby="time-slot-title" aria-busy={isLoading}>
      <p className="rental-eyebrow">TIME SLOT</p>
      <h2 id="time-slot-title">시간 선택</h2>
      {isLoading && <p className="form-hint" role="status">가능한 시간을 확인하고 있습니다.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!isLoading && !error && (
        <div className="time-slot-selector__list">
          {slots.map((slot) => {
            const reason = slot.reason ? reasonText[slot.reason] : "신청 가능";
            return (
              <button
                key={slot.id}
                type="button"
                className={selectedSlotId === slot.id ? "is-selected" : undefined}
                disabled={!slot.available}
                aria-pressed={selectedSlotId === slot.id}
                onClick={() => onSelectSlot(slot.id)}
              >
                <span>{slot.label}</span>
                <strong>{slot.startTime} — {slot.endTime}</strong>
                <small>{reason}</small>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
