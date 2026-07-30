import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminSaveRegistration, AdminSaveSection } from "./admin-save-registry";

export const reservationSettingsSaveSection = "reservationSettings" as const;

export type ReservationSettings = { naverReservationUrl: string };

type ReservationSettingsManagerProps = {
  settings?: ReservationSettings;
  onSave: (settings: ReservationSettings) => Promise<void>;
  onRegisterSave: (section: AdminSaveSection, registration: AdminSaveRegistration) => void;
};

export function ReservationSettingsManager({ settings, onSave, onRegisterSave }: ReservationSettingsManagerProps) {
  const incoming = settings ?? { naverReservationUrl: "" };
  const [baseline, setBaseline] = useState(incoming);
  const [draft, setDraft] = useState(incoming);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const previousSettings = useRef(settings);
  const dirty = draft.naverReservationUrl !== baseline.naverReservationUrl;

  useEffect(() => {
    if (previousSettings.current === settings) return;
    previousSettings.current = settings;
    if (!dirty) { setBaseline(incoming); setDraft(incoming); }
  }, [dirty, incoming, settings]);

  const save = useCallback(async () => {
    if (!dirty) return;
    setSaving(true);
    setError(undefined);
    try {
      await onSave(draft);
      setBaseline(draft);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "예약 연결을 저장하지 못했습니다.");
      throw reason;
    } finally { setSaving(false); }
  }, [dirty, draft, onSave]);

  useEffect(() => { onRegisterSave(reservationSettingsSaveSection, { dirty, save }); }, [dirty, onRegisterSave, save]);

  return <section className="admin-reservation-settings" aria-labelledby="admin-reservation-settings-title">
    <div className="admin-section-heading">
      <div><p className="rental-eyebrow">CLASS RESERVATION</p><h2 id="admin-reservation-settings-title">네이버 예약<br />연결</h2></div>
    </div>
    <p className="admin-reservation-settings__intro">상단 BOOK A CLASS와 수련 예약 카드가 이 주소로 연결됩니다. 네이버 예약 주소만 저장할 수 있습니다.</p>
    <label className="admin-reservation-settings__field">
      <span>네이버 예약 주소</span>
      <input type="url" inputMode="url" value={draft.naverReservationUrl} maxLength={1000} placeholder="https://booking.naver.com/..." onChange={(event) => setDraft({ naverReservationUrl: event.target.value })} />
    </label>
    <div className="admin-reservation-settings__footer"><span>{dirty ? "저장 대기" : "현재 예약 연결이 적용되어 있습니다."}</span><button type="button" disabled={!dirty || saving} onClick={() => void save().catch(() => undefined)}>{saving ? "저장 중…" : "예약 연결 저장"}</button></div>
    {error && <p className="admin-reservation-settings__error" role="alert">{error}</p>}
  </section>;
}
