import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminSaveRegistration, AdminSaveSection } from "./admin-save-registry";

export const classContentAdminActions = [
  "addSchedule",
  "saveSchedule",
  "deleteSchedule",
  "addDefinition",
  "saveDefinition",
  "deleteDefinition",
] as const;

export const classContentSaveSections = ["classSchedule", "classDefinitions"] as const;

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
type DraftScheduleItem = NewScheduleItem & { clientId: string; id?: string };
type DraftClassDefinition = NewClassDefinition & { clientId: string; id?: string };

type ClassContentManagerProps = {
  schedule: AdminClassScheduleItem[];
  definitions: AdminClassDefinition[];
  onAddSchedule: (item: NewScheduleItem) => Promise<{ id: string }>;
  onSaveSchedule: (item: AdminClassScheduleItem) => Promise<void>;
  onDeleteSchedule: (id: string) => Promise<void>;
  onAddDefinition: (definition: NewClassDefinition) => Promise<{ id: string }>;
  onSaveDefinition: (definition: AdminClassDefinition) => Promise<void>;
  onDeleteDefinition: (id: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  onRegisterSave: (section: AdminSaveSection, registration: AdminSaveRegistration) => void;
};

const weekdays = ["월", "화", "수", "목", "금", "토", "일"];

function localId(): string { return `draft-${crypto.randomUUID()}`; }
function scheduleDrafts(items: AdminClassScheduleItem[]): DraftScheduleItem[] { return items.map((item) => ({ ...item, clientId: item.id })); }
function definitionDrafts(items: AdminClassDefinition[]): DraftClassDefinition[] { return items.map((item) => ({ ...item, clientId: item.id })); }
function sameSchedule(left: NewScheduleItem, right: NewScheduleItem): boolean {
  return left.weekday === right.weekday && left.startTime === right.startTime && left.title === right.title && left.displayOrder === right.displayOrder && left.isActive === right.isActive;
}
function sameDefinition(left: NewClassDefinition, right: NewClassDefinition): boolean {
  return left.name === right.name && left.summary === right.summary && left.displayOrder === right.displayOrder && left.isActive === right.isActive;
}
function stripSchedule(item: DraftScheduleItem): NewScheduleItem { const { clientId: _clientId, id: _id, ...value } = item; return value; }
function stripDefinition(item: DraftClassDefinition): NewClassDefinition { const { clientId: _clientId, id: _id, ...value } = item; return value; }
function isScheduleDirty(drafts: DraftScheduleItem[], baseline: AdminClassScheduleItem[]): boolean {
  return drafts.length !== baseline.length || drafts.some((draft) => !draft.id || !baseline.some((item) => item.id === draft.id && sameSchedule(stripSchedule(draft), item)));
}
function isDefinitionDirty(drafts: DraftClassDefinition[], baseline: AdminClassDefinition[]): boolean {
  return drafts.length !== baseline.length || drafts.some((draft) => !draft.id || !baseline.some((item) => item.id === draft.id && sameDefinition(stripDefinition(draft), item)));
}
function message(reason: unknown): string { return reason instanceof Error ? reason.message : "수업 콘텐츠를 저장하지 못했습니다."; }

function WeekdaySelect({ value, onChange }: { value: number; onChange: (weekday: number) => void }) {
  return <label>요일<select value={value} onChange={(event) => onChange(Number(event.target.value))}>{weekdays.map((weekday, index) => <option value={index} key={weekday}>{weekday}</option>)}</select></label>;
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
  onRefresh,
  onRegisterSave,
}: ClassContentManagerProps) {
  const [scheduleBaseline, setScheduleBaseline] = useState(schedule);
  const [definitionBaseline, setDefinitionBaseline] = useState(definitions);
  const [scheduleDraft, setScheduleDraft] = useState(() => scheduleDrafts(schedule));
  const [definitionDraft, setDefinitionDraft] = useState(() => definitionDrafts(definitions));
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [savingDefinitions, setSavingDefinitions] = useState(false);
  const [scheduleError, setScheduleError] = useState<string>();
  const [definitionError, setDefinitionError] = useState<string>();
  const previousSchedule = useRef(schedule);
  const previousDefinitions = useRef(definitions);
  const scheduleDirty = isScheduleDirty(scheduleDraft, scheduleBaseline);
  const definitionsDirty = isDefinitionDirty(definitionDraft, definitionBaseline);

  useEffect(() => {
    if (previousSchedule.current === schedule) return;
    previousSchedule.current = schedule;
    if (!scheduleDirty) { setScheduleBaseline(schedule); setScheduleDraft(scheduleDrafts(schedule)); }
  }, [schedule, scheduleDirty]);
  useEffect(() => {
    if (previousDefinitions.current === definitions) return;
    previousDefinitions.current = definitions;
    if (!definitionsDirty) { setDefinitionBaseline(definitions); setDefinitionDraft(definitionDrafts(definitions)); }
  }, [definitions, definitionsDirty]);

  const saveScheduleSection = useCallback(async () => {
    if (!scheduleDirty) return;
    if (scheduleDraft.some((item) => !item.title.trim())) throw new Error("시간표 제목을 입력해 주세요.");
    setSavingSchedule(true);
    setScheduleError(undefined);
    try {
      let nextDraft = scheduleDraft;
      for (const item of scheduleDraft) {
        const value = stripSchedule(item);
        if (!item.id) {
          const created = await onAddSchedule(value);
          nextDraft = nextDraft.map((draft) => draft.clientId === item.clientId ? { ...draft, id: created.id } : draft);
          continue;
        }
        const original = scheduleBaseline.find((saved) => saved.id === item.id);
        if (original && !sameSchedule(value, original)) await onSaveSchedule({ ...value, id: item.id });
      }
      const draftIds = new Set(nextDraft.flatMap((item) => item.id ? [item.id] : []));
      for (const item of scheduleBaseline) if (!draftIds.has(item.id)) await onDeleteSchedule(item.id);
      setScheduleBaseline(nextDraft.filter((item): item is DraftScheduleItem & { id: string } => Boolean(item.id)).map((item) => ({ ...stripSchedule(item), id: item.id })));
      setScheduleDraft(nextDraft);
      await onRefresh();
    } catch (reason) {
      setScheduleError(message(reason));
      throw reason;
    } finally { setSavingSchedule(false); }
  }, [onAddSchedule, onDeleteSchedule, onRefresh, onSaveSchedule, scheduleBaseline, scheduleDirty, scheduleDraft]);

  const saveDefinitionSection = useCallback(async () => {
    if (!definitionsDirty) return;
    if (definitionDraft.some((item) => !item.name.trim() || !item.summary.trim())) throw new Error("수업 소개의 이름과 요약을 입력해 주세요.");
    setSavingDefinitions(true);
    setDefinitionError(undefined);
    try {
      let nextDraft = definitionDraft;
      for (const item of definitionDraft) {
        const value = stripDefinition(item);
        if (!item.id) {
          const created = await onAddDefinition(value);
          nextDraft = nextDraft.map((draft) => draft.clientId === item.clientId ? { ...draft, id: created.id } : draft);
          continue;
        }
        const original = definitionBaseline.find((saved) => saved.id === item.id);
        if (original && !sameDefinition(value, original)) await onSaveDefinition({ ...value, id: item.id });
      }
      const draftIds = new Set(nextDraft.flatMap((item) => item.id ? [item.id] : []));
      for (const item of definitionBaseline) if (!draftIds.has(item.id)) await onDeleteDefinition(item.id);
      setDefinitionBaseline(nextDraft.filter((item): item is DraftClassDefinition & { id: string } => Boolean(item.id)).map((item) => ({ ...stripDefinition(item), id: item.id })));
      setDefinitionDraft(nextDraft);
      await onRefresh();
    } catch (reason) {
      setDefinitionError(message(reason));
      throw reason;
    } finally { setSavingDefinitions(false); }
  }, [definitionBaseline, definitionDraft, definitionsDirty, onAddDefinition, onDeleteDefinition, onRefresh, onSaveDefinition]);

  useEffect(() => { onRegisterSave("classSchedule", { dirty: scheduleDirty, save: saveScheduleSection }); }, [onRegisterSave, saveScheduleSection, scheduleDirty]);
  useEffect(() => { onRegisterSave("classDefinitions", { dirty: definitionsDirty, save: saveDefinitionSection }); }, [definitionsDirty, onRegisterSave, saveDefinitionSection]);

  return <section className="admin-class-content" aria-labelledby="admin-class-content-title">
    <div className="admin-section-heading"><p className="rental-eyebrow">CLASS CONTENT</p><h2 id="admin-class-content-title">수업 관리</h2></div>
    <ClassGroupHeading title="주간 시간표" count={scheduleDraft.length} dirty={scheduleDirty} saving={savingSchedule} onSave={saveScheduleSection} />
    <div className="admin-class-content__rows">
      {scheduleDraft.map((item) => <ScheduleRow key={item.clientId} item={item} onChange={(next) => setScheduleDraft((current) => current.map((draft) => draft.clientId === next.clientId ? next : draft))} onDelete={() => setScheduleDraft((current) => current.filter((draft) => draft.clientId !== item.clientId))} />)}
      <button className="admin-class-content__add" type="button" onClick={() => setScheduleDraft((current) => [...current, { clientId: localId(), weekday: 0, startTime: null, title: "", displayOrder: 0, isActive: true }])}>시간표 추가</button>
    </div>
    {scheduleError && <p className="admin-class-content__error" role="alert">{scheduleError}</p>}
    <ClassGroupHeading title="수업 소개" count={definitionDraft.length} dirty={definitionsDirty} saving={savingDefinitions} onSave={saveDefinitionSection} />
    <div className="admin-class-content__rows">
      {definitionDraft.map((definition) => <DefinitionRow key={definition.clientId} definition={definition} onChange={(next) => setDefinitionDraft((current) => current.map((draft) => draft.clientId === next.clientId ? next : draft))} onDelete={() => setDefinitionDraft((current) => current.filter((draft) => draft.clientId !== definition.clientId))} />)}
      <button className="admin-class-content__add" type="button" onClick={() => setDefinitionDraft((current) => [...current, { clientId: localId(), name: "", summary: "", displayOrder: 0, isActive: true }])}>수업 소개 추가</button>
    </div>
    {definitionError && <p className="admin-class-content__error" role="alert">{definitionError}</p>}
  </section>;
}

function ClassGroupHeading({ title, count, dirty, saving, onSave }: { title: string; count: number; dirty: boolean; saving: boolean; onSave: () => Promise<void> }) {
  return <div className="admin-class-content__group-heading"><h3>{title}</h3><div><span>{dirty ? "저장 대기" : `${count}개 항목`}</span><button type="button" disabled={!dirty || saving} onClick={() => void onSave().catch(() => undefined)}>{saving ? "저장 중…" : "이 섹션 저장"}</button></div></div>;
}

function ScheduleRow({ item, onChange, onDelete }: { item: DraftScheduleItem; onChange: (item: DraftScheduleItem) => void; onDelete: () => void }) {
  return <div className="admin-class-content__form admin-class-content__form--schedule"><fieldset><WeekdaySelect value={item.weekday} onChange={(weekday) => onChange({ ...item, weekday })} /><label>시작 시간<input type="time" value={item.startTime ?? ""} onChange={(event) => onChange({ ...item, startTime: event.target.value || null })} /></label><label>제목<input maxLength={120} value={item.title} onChange={(event) => onChange({ ...item, title: event.target.value })} /></label><label>순서<input type="number" step="1" value={item.displayOrder} onChange={(event) => onChange({ ...item, displayOrder: Number(event.target.value) })} /></label><label className="admin-class-content__check"><input type="checkbox" checked={item.isActive} onChange={(event) => onChange({ ...item, isActive: event.target.checked })} />공개</label><div className="admin-class-content__actions"><button type="button" onClick={onDelete}>삭제</button></div></fieldset></div>;
}

function DefinitionRow({ definition, onChange, onDelete }: { definition: DraftClassDefinition; onChange: (item: DraftClassDefinition) => void; onDelete: () => void }) {
  return <div className="admin-class-content__form admin-class-content__form--definition"><fieldset><label>이름<input maxLength={80} value={definition.name} onChange={(event) => onChange({ ...definition, name: event.target.value })} /></label><label>요약<input maxLength={1000} value={definition.summary} onChange={(event) => onChange({ ...definition, summary: event.target.value })} /></label><label>순서<input type="number" step="1" value={definition.displayOrder} onChange={(event) => onChange({ ...definition, displayOrder: Number(event.target.value) })} /></label><label className="admin-class-content__check"><input type="checkbox" checked={definition.isActive} onChange={(event) => onChange({ ...definition, isActive: event.target.checked })} />공개</label><div className="admin-class-content__actions"><button type="button" onClick={onDelete}>삭제</button></div></fieldset></div>;
}
