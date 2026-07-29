import { useEffect, useState } from "react";
import type { SpaceAvailabilitySlot } from "../../types";
import { SpaceBookingCalendar } from "./SpaceBookingCalendar";
import { SpaceBookingForm } from "./SpaceBookingForm";
import { TimeSlotSelector } from "./TimeSlotSelector";
import { usePublicRentalGuide } from "./rental-guide";

function seoulToday(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function RentalPage() {
  const [bookingDate, setBookingDate] = useState(seoulToday);
  const [slots, setSlots] = useState<SpaceAvailabilitySlot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [refreshNonce, setRefreshNonce] = useState(0);
  const guide = usePublicRentalGuide();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    setSelectedSlotId("");
    fetch(`/api/space/availability/${bookingDate}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("가능한 시간을 불러오지 못했습니다.");
        return response.json() as Promise<{ slots?: SpaceAvailabilitySlot[] }>;
      })
      .then((data) => {
        if (!cancelled) setSlots(Array.isArray(data.slots) ? data.slots : []);
      })
      .catch(() => {
        if (!cancelled) {
          setSlots([]);
          setError("가능한 시간을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [bookingDate, refreshNonce]);

  return (
    <main className="rental-page">
      <header className="rental-page__header">
        <a href="/" aria-label="A.P YOGA 홈으로">A.P YOGA</a>
        <a href="/">HOME ↗</a>
      </header>
      <div className="rental-page__layout">
        <SpaceBookingCalendar selectedDate={bookingDate} onSelectDate={setBookingDate} />
        <aside className="rental-page__request" aria-label="대관 신청">
          <TimeSlotSelector
            slots={slots}
            selectedSlotId={selectedSlotId}
            onSelectSlot={setSelectedSlotId}
            isLoading={loading}
            error={error}
            bookingDate={bookingDate}
            guide={guide}
          />
          <SpaceBookingForm
            bookingDate={bookingDate}
            timeSlotId={selectedSlotId}
            onSubmitted={() => {
              setSelectedSlotId("");
              setRefreshNonce((value) => value + 1);
            }}
          />
        </aside>
      </div>
    </main>
  );
}
