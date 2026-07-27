import { useEffect, useState } from "react";

export const classContentAdminActions = [
  "addSchedule",
  "saveSchedule",
  "deleteSchedule",
  "addDefinition",
  "saveDefinition",
  "deleteDefinition",
] as const;

export type AdminClassScheduleItem = {
  id: string;
  weekday: number;
  startTime: string | null;
  title: string;
  displayOrder: number;
  isActive: boolean;
};

export type AdminClassDefinition = {
  id: string;
  name: string;
  summary: string;
  displayOrder: number;
  isActive: boolean;
};

type NewScheduleItem = Omit<AdminClassScheduleItem, "id">;
type NewClassDefinition = Omit<AdminClassDefinition, "id">;

type ClassContentManagerProps = {
  schedule: AdminClassScheduleItem[];
  definitions: AdminClassDefinition[];
  onAddSchedule: (item: NewScheduleItem) => Promise<void>;
  onSaveSchedule: (item: AdminClassScheduleItem) => Promise<void>;
  onDeleteSchedule: (id: string) => Promise<void>;
  onAddDefinition: (definition: NewClassDefinition) => Promise<void>;
  onSaveDefinition: (definition: AdminClassDefinition) => Promise<void>;
  onDeleteDefinition: (id: string) => Promise<void>;
};

const weekdays = ["월", "화", "수", "목", "금", "토", "일"];

function message(reason: unknown): string {
  return reason instanceof Error ? reason.message : "수업 콘텐츠를 저장하지 못했습니다.";
}

function WeekdaySelect({ value, onChange }: { value: number; onChange: (weekday: number) => void }) {
  return <label>요일
    <select value={value} onChange={(event) => onChange(Number(event.target.value))}>
      {weekdays.map((weekday, index) => <option value={index} key={weekday}>{weekday}</option>)}
    </select>
  </label>;
}

export function ClassContentManager({
  schedule,
  definitions,
  onAddSchedule,
  onSaveSchedule,
  onDeleteSchedule,
  onAddDefinition,
  onSaveDefinition,
  onDeleteDefinition,
}: ClassContentManagerProps) {
  return <section className="admin-class-content" aria-labelledby="admin-class-content-title">
    <div className="admin-section-heading">
      <p className="rental-eyebrow">CLASS CONTENT</p>
      <h2 id="admin-class-content-title">수업 관리</h2>
    </div>
    <div className="admin-class-content__group">
      <div className="admin-class-content__group-heading">
        <h3>주간 시간표</h3>
        <span>{schedule.length}개 항목</span>
      </div>
      <ScheduleAddRow onAdd={onAddSchedule} />
      <div className="admin-class-content__rows">
        {schedule.length === 0 ? <p className="admin-empty">등록된 시간표가 없습니다.</p> : schedule.map((item) => (
          <ScheduleRow key={item.id} item={item} onSave={onSaveSchedule} onDelete={onDeleteSchedule} />
        ))}
      </div>
    </div>
    <div className="admin-class-content__group">
      <div className="admin-class-content__group-heading">
        <h3>수업 소개</h3>
        <span>{definitions.length}개 항목</span>
      </div>
      <DefinitionAddRow onAdd={onAddDefinition} />
      <div className="admin-class-content__rows">
        {definitions.length === 0 ? <p className="admin-empty">등록된 수업 소개가 없습니다.</p> : definitions.map((definition) => (
          <DefinitionRow key={definition.id} definition={definition} onSave={onSaveDefinition} onDelete={onDeleteDefinition} />
        ))}
      </div>
    </div>
  </section>;
}

function ScheduleFields({ draft, setDraft }: {
  draft: NewScheduleItem;
  setDraft: (draft: NewScheduleItem) => void;
}) {
  return <>
    <WeekdaySelect value={draft.weekday} onChange={(weekday) => setDraft({ ...draft, weekday })} />
    <label>시작 시간
      <input type="time" value={draft.startTime ?? ""} onChange={(event) => setDraft({ ...draft, startTime: event.target.value || null })} />
    </label>
    <label>제목
      <input required maxLength={120} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
    </label>
    <label>순서
      <input type="number" step="1" value={draft.displayOrder} onChange={(event) => setDraft({ ...draft, displayOrder: Number(event.target.value) })} />
    </label>
    <label className="admin-class-content__check">
      <input type="checkbox" checked={draft.isActive} onChange={(event) => setDraft({ ...draft, isActive: event.target.checked })} />
      공개
    </label>
  </>;
}

function ScheduleAddRow({ onAdd }: { onAdd: (item: NewScheduleItem) => Promise<void> }) {
  const empty: NewScheduleItem = { weekday: 0, startTime: null, title: "", displayOrder: 0, isActive: true };
  const [draft, setDraft] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  async function add() {
    setSaving(true);
    setError(undefined);
    try {
      await onAdd(draft);
      setDraft(empty);
    } catch (reason) {
      setError(message(reason));
    } finally {
      setSaving(false);
    }
  }

  return <form className="admin-class-content__form admin-class-content__form--schedule" onSubmit={(event) => { event.preventDefault(); void add(); }}>
    <fieldset disabled={saving}>
      <ScheduleFields draft={draft} setDraft={setDraft} />
      <button type="submit">시간표 추가</button>
    </fieldset>
    {error && <p className="admin-class-content__error" role="alert">{error}</p>}
  </form>;
}

function ScheduleRow({ item, onSave, onDelete }: {
  item: AdminClassScheduleItem;
  onSave: (item: AdminClassScheduleItem) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState(item);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => setDraft(item), [item]);

  async function mutate(operation: () => Promise<void>) {
    setSaving(true);
    setError(undefined);
    try {
      await operation();
    } catch (reason) {
      setError(message(reason));
    } finally {
      setSaving(false);
    }
  }

  return <div className="admin-class-content__form admin-class-content__form--schedule">
    <fieldset disabled={saving}>
      <ScheduleFields draft={draft} setDraft={(next) => setDraft({ ...draft, ...next })} />
      <div className="admin-class-content__actions">
        <button type="button" onClick={() => void mutate(() => onSave(draft))}>저장</button>
        <button type="button" onClick={() => void mutate(() => onDelete(item.id))}>삭제</button>
      </div>
    </fieldset>
    {error && <p className="admin-class-content__error" role="alert">{error}</p>}
  </div>;
}

function DefinitionFields({ draft, setDraft }: {
  draft: NewClassDefinition;
  setDraft: (draft: NewClassDefinition) => void;
}) {
  return <>
    <label>이름
      <input required maxLength={80} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
    </label>
    <label>요약
      <input required maxLength={1000} value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} />
    </label>
    <label>순서
      <input type="number" step="1" value={draft.displayOrder} onChange={(event) => setDraft({ ...draft, displayOrder: Number(event.target.value) })} />
    </label>
    <label className="admin-class-content__check">
      <input type="checkbox" checked={draft.isActive} onChange={(event) => setDraft({ ...draft, isActive: event.target.checked })} />
      공개
    </label>
  </>;
}

function DefinitionAddRow({ onAdd }: { onAdd: (definition: NewClassDefinition) => Promise<void> }) {
  const empty: NewClassDefinition = { name: "", summary: "", displayOrder: 0, isActive: true };
  const [draft, setDraft] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  async function add() {
    setSaving(true);
    setError(undefined);
    try {
      await onAdd(draft);
      setDraft(empty);
    } catch (reason) {
      setError(message(reason));
    } finally {
      setSaving(false);
    }
  }

  return <form className="admin-class-content__form admin-class-content__form--definition" onSubmit={(event) => { event.preventDefault(); void add(); }}>
    <fieldset disabled={saving}>
      <DefinitionFields draft={draft} setDraft={setDraft} />
      <button type="submit">수업 소개 추가</button>
    </fieldset>
    {error && <p className="admin-class-content__error" role="alert">{error}</p>}
  </form>;
}

function DefinitionRow({ definition, onSave, onDelete }: {
  definition: AdminClassDefinition;
  onSave: (definition: AdminClassDefinition) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState(definition);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => setDraft(definition), [definition]);

  async function mutate(operation: () => Promise<void>) {
    setSaving(true);
    setError(undefined);
    try {
      await operation();
    } catch (reason) {
      setError(message(reason));
    } finally {
      setSaving(false);
    }
  }

  return <div className="admin-class-content__form admin-class-content__form--definition">
    <fieldset disabled={saving}>
      <DefinitionFields draft={draft} setDraft={(next) => setDraft({ ...draft, ...next })} />
      <div className="admin-class-content__actions">
        <button type="button" onClick={() => void mutate(() => onSave(draft))}>저장</button>
        <button type="button" onClick={() => void mutate(() => onDelete(definition.id))}>삭제</button>
      </div>
    </fieldset>
    {error && <p className="admin-class-content__error" role="alert">{error}</p>}
  </div>;
}
