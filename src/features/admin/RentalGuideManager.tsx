import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminRentalGuide } from "../../types";
import type { AdminSaveRegistration, AdminSaveSection } from "./admin-save-registry";

export const rentalGuideSaveSection = "rentalGuide" as const;

const emptyGuide: AdminRentalGuide = {
  capacity: "", capacityPublic: true,
  availableHours: "", availableHoursPublic: true,
  equipment: "", equipmentPublic: true,
  locationNote: "", locationNotePublic: true,
  policyNote: "", policyNotePublic: true,
  pricing: "", pricingPublic: false,
};

const fields: Array<{ name: keyof Pick<AdminRentalGuide, "capacity" | "availableHours" | "equipment" | "locationNote" | "policyNote" | "pricing">; label: string; placeholder: string }> = [
  { name: "capacity", label: "수용 인원", placeholder: "예: 최대 12명" },
  { name: "availableHours", label: "이용 가능 시간", placeholder: "예: 평일 10:00–20:00" },
  { name: "equipment", label: "기본 제공 장비", placeholder: "예: 요가 매트, 블루투스 스피커" },
  { name: "locationNote", label: "위치·오시는 길", placeholder: "방문 전 참고할 안내" },
  { name: "policyNote", label: "이용·취소 안내", placeholder: "대관 전 확인할 안내" },
  { name: "pricing", label: "가격 안내", placeholder: "가격 확정 후 공개할 수 있습니다" },
];

function sameGuide(left: AdminRentalGuide, right: AdminRentalGuide): boolean {
  return fields.every(({ name }) => left[name] === right[name] && left[`${name}Public`] === right[`${name}Public`]);
}

type RentalGuideManagerProps = {
  guide?: AdminRentalGuide;
  onSave: (guide: AdminRentalGuide) => Promise<void>;
  onRegisterSave: (section: AdminSaveSection, registration: AdminSaveRegistration) => void;
};

export function RentalGuideManager({ guide, onSave, onRegisterSave }: RentalGuideManagerProps) {
  const incoming = guide ?? emptyGuide;
  const [baseline, setBaseline] = useState(incoming);
  const [draft, setDraft] = useState(incoming);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const previousGuide = useRef(guide);
  const dirty = !sameGuide(draft, baseline);

  useEffect(() => {
    if (previousGuide.current === guide) return;
    previousGuide.current = guide;
    if (!dirty) { setBaseline(incoming); setDraft(incoming); }
  }, [dirty, guide, incoming]);

  const save = useCallback(async () => {
    if (!dirty) return;
    setSaving(true);
    setError(undefined);
    try {
      await onSave(draft);
      setBaseline(draft);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "대관 안내를 저장하지 못했습니다.");
      throw reason;
    } finally { setSaving(false); }
  }, [dirty, draft, onSave]);

  useEffect(() => { onRegisterSave(rentalGuideSaveSection, { dirty, save }); }, [dirty, onRegisterSave, save]);

  return <section className="admin-rental-guide" aria-labelledby="admin-rental-guide-title">
    <div className="admin-section-heading"><p className="rental-eyebrow">RENTAL GUIDE</p><h2 id="admin-rental-guide-title">대관 안내</h2></div>
    <p className="admin-rental-guide__intro">입력하고 공개한 항목만 랜딩 페이지에 표시됩니다. 가격은 기본 비공개입니다.</p>
    <div className="admin-rental-guide__rows">
      {fields.map(({ name, label, placeholder }) => <label key={name} className="admin-rental-guide__row">
        <span>{label}</span>
        <textarea value={draft[name]} maxLength={2000} placeholder={placeholder} onChange={(event) => setDraft((current) => ({ ...current, [name]: event.target.value }))} />
        <span className="admin-rental-guide__public"><input type="checkbox" checked={draft[`${name}Public`]} onChange={(event) => setDraft((current) => ({ ...current, [`${name}Public`]: event.target.checked }))} />공개</span>
      </label>)}
    </div>
    <div className="admin-rental-guide__footer"><span>{dirty ? "저장 대기" : "공개 안내가 최신 상태입니다."}</span><button type="button" disabled={!dirty || saving} onClick={() => void save().catch(() => undefined)}>{saving ? "저장 중…" : "대관 안내 저장"}</button></div>
    {error && <p className="admin-rental-guide__error" role="alert">{error}</p>}
  </section>;
}
