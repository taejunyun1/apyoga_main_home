import { useRef, useState } from "react";

export const scheduleImageImportActions = [
  "analyze",
  "editDraft",
  "deleteDraft",
  "addDraft",
  "applyAll",
] as const;

export type ScheduleImportItem = {
  weekday: number;
  startTime: string;
  title: string;
  displayOrder: number;
};

type DraftScheduleImportItem = ScheduleImportItem & { draftId: number };

type ScheduleImageImportProps = {
  onAnalyze: (file: File) => Promise<ScheduleImportItem[]>;
  onApply: (items: ScheduleImportItem[]) => Promise<void>;
};

export const SCHEDULE_IMAGE_IMPORT_MAX_ITEMS = 50;

const weekdays = ["월", "화", "수", "목", "금", "토", "일"];
const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;

export function canApplyScheduleImportDraft(items: ScheduleImportItem[]): {
  canApply: boolean;
  error?: string;
} {
  return items.length > SCHEDULE_IMAGE_IMPORT_MAX_ITEMS
    ? { canApply: false, error: "시간표는 최대 50개 항목만 적용할 수 있습니다." }
    : { canApply: true };
}

function errorMessage(reason: unknown): string {
  return reason instanceof Error ? reason.message : "시간표 이미지를 처리하지 못했습니다.";
}

export function ScheduleImageImport({ onAnalyze, onApply }: ScheduleImageImportProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const nextDraftId = useRef(0);
  const [file, setFile] = useState<File>();
  const [drafts, setDrafts] = useState<DraftScheduleImportItem[]>([]);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string>();

  const addDraftIds = (items: ScheduleImportItem[]): DraftScheduleImportItem[] =>
    items.map((item) => ({ ...item, draftId: ++nextDraftId.current }));

  async function analyze(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    setAnalyzing(true);
    setError(undefined);
    try {
      setDrafts(addDraftIds(await onAnalyze(file)));
      setHasAnalyzed(true);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setAnalyzing(false);
    }
  }

  function editDraft(draftId: number, patch: Partial<ScheduleImportItem>) {
    setDrafts((current) => current.map((item) =>
      item.draftId === draftId ? { ...item, ...patch } : item));
  }

  function deleteDraft(draftId: number) {
    setDrafts((current) => current.filter((item) => item.draftId !== draftId));
  }

  function addDraft() {
    setDrafts((current) => [...current, {
      draftId: ++nextDraftId.current,
      weekday: 0,
      startTime: "09:00",
      title: "",
      displayOrder: current.length + 1,
    }]);
  }

  async function applyAll() {
    const applyEligibility = canApplyScheduleImportDraft(drafts);
    if (!applyEligibility.canApply) {
      setError(applyEligibility.error);
      return;
    }
    if (!window.confirm("저장된 전체 시간표가 현재 초안으로 교체됩니다. 계속 적용할까요?")) return;
    setApplying(true);
    setError(undefined);
    try {
      await onApply(drafts.map(({ draftId: _draftId, ...item }) => item));
      setFile(undefined);
      setDrafts([]);
      setHasAnalyzed(false);
      if (inputRef.current) inputRef.current.value = "";
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setApplying(false);
    }
  }

  const draftIsValid = drafts.length > 0 && drafts.every((item) =>
    item.weekday >= 0
    && item.weekday <= 6
    && validTime.test(item.startTime)
    && item.title.trim().length > 0
    && item.title.length <= 120
    && Number.isInteger(item.displayOrder));
  const applyEligibility = canApplyScheduleImportDraft(drafts);
  const displayedError = error ?? applyEligibility.error;
  const working = analyzing || applying;

  return <section className="schedule-image-import" aria-labelledby="schedule-image-import-title">
    <div className="admin-section-heading">
      <p className="rental-eyebrow">SCHEDULE IMPORT</p>
      <h2 id="schedule-image-import-title">시간표 사진 가져오기</h2>
    </div>
    <p className="schedule-image-import__intro">
      JPG, PNG 또는 WEBP 시간표를 분석한 뒤 인식 결과를 검토하고 수정해 주세요.
    </p>
    <form className="schedule-image-import__analyze" onSubmit={analyze}>
      <label>시간표 사진
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={working}
          onChange={(event) => {
            setFile(event.target.files?.[0]);
            setError(undefined);
          }}
        />
      </label>
      <button type="submit" disabled={!file || working}>
        {analyzing ? "분석 중…" : "시간표 분석"}
      </button>
      {file && <span>{file.name}</span>}
    </form>
    {displayedError && <p className="schedule-image-import__error" role="alert">{displayedError}</p>}
    {hasAnalyzed && <div className="schedule-image-import__drafts">
      <div className="schedule-image-import__draft-heading">
        <h3>인식 결과</h3>
        <span>{drafts.length}개 항목</span>
      </div>
      {drafts.length === 0
        ? <p className="admin-empty">인식된 시간표가 없습니다. 항목을 직접 추가해 주세요.</p>
        : <div className="schedule-image-import__rows">
          {drafts.map((draft) => <div className="schedule-image-import__row" key={draft.draftId}>
            <label>요일
              <select
                value={draft.weekday}
                disabled={working}
                onChange={(event) => editDraft(draft.draftId, { weekday: Number(event.target.value) })}
              >
                {weekdays.map((weekday, index) =>
                  <option value={index} key={weekday}>{weekday}</option>)}
              </select>
            </label>
            <label>시작 시간
              <input
                type="time"
                required
                value={draft.startTime}
                disabled={working}
                onChange={(event) => editDraft(draft.draftId, { startTime: event.target.value })}
              />
            </label>
            <label>제목
              <input
                required
                maxLength={120}
                value={draft.title}
                disabled={working}
                onChange={(event) => editDraft(draft.draftId, { title: event.target.value })}
              />
            </label>
            <label>순서
              <input
                type="number"
                step="1"
                value={draft.displayOrder}
                disabled={working}
                onChange={(event) => editDraft(draft.draftId, { displayOrder: Number(event.target.value) })}
              />
            </label>
            <button type="button" disabled={working} onClick={() => deleteDraft(draft.draftId)}>삭제</button>
          </div>)}
        </div>}
      <div className="schedule-image-import__footer">
        <button type="button" disabled={working || drafts.length >= 50} onClick={addDraft}>항목 추가</button>
        <p>적용하면 현재 저장된 전체 시간표가 이 초안으로 교체됩니다.</p>
        <button type="button" disabled={working || !draftIsValid || !applyEligibility.canApply} onClick={() => void applyAll()}>
          {applying ? "적용 중…" : "전체 시간표로 적용"}
        </button>
      </div>
    </div>}
  </section>;
}
