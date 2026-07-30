import { useCallback, useEffect, useMemo, useState } from "react";
import type { AdminRentalGuide, SpaceTimeSlot } from "../../types";
import {
  ClassContentManager,
  type AdminClassDefinition,
  type AdminClassScheduleItem,
} from "./ClassContentManager";
import { RentalBookingList, type AdminBooking } from "./RentalBookingList";
import { buildBookingsCsv } from "./booking-export";
import { emptyBookingFilters, type BookingFilters } from "./RentalBookingList";
import { monthDateRange, monthKey } from "./rental-booking-view";
import { RentalCalendar, type AdminBlockedSlot } from "./RentalCalendar";
import { RentalGuideManager } from "./RentalGuideManager";
import { ReservationSettingsManager, type ReservationSettings } from "./ReservationSettingsManager";
import { ScheduleImageImport, type ScheduleImportItem } from "./ScheduleImageImport";
import {
  saveDirtyAdminSections,
  type AdminSaveRegistration,
  type AdminSaveSection,
} from "./admin-save-registry";
import { AdminAuditHistory, AdminInsights } from "./AdminInsights";
import {
  AdminNavigation,
  AdminPanel,
  adminViewFromHash,
  adminViewHash,
  type AdminView,
} from "./AdminNavigation";

export const adminRentalActions = ["approve", "reject", "cancel", "complete", "block", "editSlot"] as const;

export function shouldShowAdminDashboardLoading(loading: boolean, hasLoaded: boolean): boolean {
  return loading && !hasLoaded;
}

export async function reloadAfterAdminClassMutation(
  mutate: () => Promise<void>,
  reload: () => Promise<void>,
): Promise<void> {
  await mutate();
  await reload();
}

function seoulToday(): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function adminRequestErrorMessage(payload: unknown): string {
  if (payload !== null
    && typeof payload === "object"
    && "error" in payload
    && typeof payload.error === "string"
    && payload.error.trim().length > 0
    && payload.error.length <= 200) {
    return payload.error;
  }
  return "관리자 데이터를 저장하지 못했습니다.";
}

export function allAdminChangesSavedMessage(saved: AdminSaveSection[]): string {
  return `${saved.length}개 섹션의 변경사항을 저장했습니다.`;
}

export function shouldWarnBeforeAdminUnload(hasUnsavedChanges: boolean): boolean {
  return hasUnsavedChanges;
}

export function formatAdminSaveTime(date: Date): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function lastAdminSaveMessage(date: Date): string {
  return `마지막 저장: ${formatAdminSaveTime(date)}`;
}

export function bookingStatusUpdateNotice(status: "sent" | "failed"): string {
  return status === "sent" ? "신청 상태를 변경하고 신청자 안내 메일을 발송했습니다." : "신청 상태는 변경했지만 신청자 안내 메일 발송에 실패했습니다.";
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { credentials: "same-origin", ...options });
  if (!response.ok) throw new Error(adminRequestErrorMessage(await response.json().catch(() => null)));
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

type AdminRentalDashboardProps = { onLogout: () => void };

export function AdminRentalDashboard({ onLogout }: AdminRentalDashboardProps) {
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [calendarBookings, setCalendarBookings] = useState<AdminBooking[]>([]);
  const [bookingFilters, setBookingFilters] = useState<BookingFilters>(emptyBookingFilters);
  const [selectedBookingMonth, setSelectedBookingMonth] = useState(() => monthKey(new Date()));
  const [blocks, setBlocks] = useState<AdminBlockedSlot[]>([]);
  const [slots, setSlots] = useState<SpaceTimeSlot[]>([]);
  const [guide, setGuide] = useState<AdminRentalGuide>();
  const [reservationSettings, setReservationSettings] = useState<ReservationSettings>();
  const [schedule, setSchedule] = useState<AdminClassScheduleItem[]>([]);
  const [definitions, setDefinitions] = useState<AdminClassDefinition[]>([]);
  const [workingId, setWorkingId] = useState<string>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [saveRegistrations, setSaveRegistrations] = useState<Partial<Record<AdminSaveSection, AdminSaveRegistration>>>({});
  const [savingAll, setSavingAll] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string>();
  const [lastSavedAt, setLastSavedAt] = useState<Date>();
  const [activeView, setActiveView] = useState<AdminView>(() => adminViewFromHash(window.location.hash));
  const bookingRange = useMemo(() => monthDateRange(selectedBookingMonth), [selectedBookingMonth]);

  const reload = useCallback(async (throwOnError = false) => {
    setLoading(true);
    setError(undefined);
    try {
      const bookingParams = new URLSearchParams({
        from: bookingRange.from,
        to: bookingRange.to,
        ...(bookingFilters.status ? { status: bookingFilters.status } : {}),
      });
      const [bookingData, calendarBookingData, blockData, slotData, guideData, reservationSettingsData, scheduleData, definitionData] = await Promise.all([
        request<{ bookings: AdminBooking[] }>(`/api/admin/space/bookings?${bookingParams}`),
        request<{ bookings: AdminBooking[] }>("/api/admin/space/bookings"),
        request<{ blockedSlots: AdminBlockedSlot[] }>("/api/admin/space/blocked-slots"),
        request<{ slots: Array<SpaceTimeSlot & { start_time?: string; end_time?: string; is_active?: number; display_order?: number }> }>("/api/admin/space/time-slots"),
        request<{ guide: AdminRentalGuide }>("/api/admin/space/guide"),
        request<{ settings: ReservationSettings }>("/api/admin/reservation-settings"),
        request<{ schedule: Array<{ id: string; weekday: number; start_time: string | null; title: string; display_order: number; is_active: number }> }>("/api/admin/classes/schedule"),
        request<{ definitions: Array<{ id: string; name: string; summary: string; display_order: number; is_active: number }> }>("/api/admin/classes/definitions"),
      ]);
      setBookings(bookingData.bookings ?? []);
      setCalendarBookings(calendarBookingData.bookings ?? []);
      setBlocks(blockData.blockedSlots ?? []);
      setSlots((slotData.slots ?? []).map((slot) => ({
        ...slot,
        startTime: slot.startTime ?? slot.start_time ?? "",
        endTime: slot.endTime ?? slot.end_time ?? "",
        isActive: slot.isActive ?? Boolean(slot.is_active),
        displayOrder: slot.displayOrder ?? slot.display_order ?? 0,
      })));
      setGuide(guideData.guide);
      setReservationSettings(reservationSettingsData.settings);
      setSchedule((scheduleData.schedule ?? []).map((item) => ({
        id: item.id,
        weekday: item.weekday,
        startTime: item.start_time,
        title: item.title,
        displayOrder: item.display_order,
        isActive: Boolean(item.is_active),
      })));
      setDefinitions((definitionData.definitions ?? []).map((definition) => ({
        id: definition.id,
        name: definition.name,
        summary: definition.summary,
        displayOrder: definition.display_order,
        isActive: Boolean(definition.is_active),
      })));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "관리자 데이터를 불러오지 못했습니다.");
      if (throwOnError) throw reason;
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, [bookingFilters.status, bookingRange.from, bookingRange.to]);

  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    const syncHash = () => setActiveView(adminViewFromHash(window.location.hash));
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  const today = seoulToday();
  const monthPrefix = today.slice(0, 7);
  const summary = useMemo(() => ({
    pending: calendarBookings.filter((booking) => booking.status === "pending").length,
    today: calendarBookings.filter((booking) => booking.booking_date === today && (booking.status === "pending" || booking.status === "approved")).length,
    month: calendarBookings.filter((booking) => booking.booking_date.startsWith(monthPrefix) && (booking.status === "pending" || booking.status === "approved")).length,
  }), [calendarBookings, monthPrefix, today]);

  async function action(bookingId: string, actionName: "approve" | "reject" | "cancel" | "complete", detail: { adminNote: string; rejectionReason: string }) {
    setWorkingId(bookingId);
    try {
      const result = await request<{ email?: { status?: "sent" | "failed" } }>(`/api/admin/space/bookings/${bookingId}/${actionName}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(detail) });
      await reload();
      if (result.email?.status) setSaveNotice(bookingStatusUpdateNotice(result.email.status));
      setLastSavedAt(new Date());
    } catch (reason) { setError(reason instanceof Error ? reason.message : "상태를 변경하지 못했습니다."); }
    finally { setWorkingId(undefined); }
  }
  async function saveBookingDetail(bookingId: string, detail: { adminNote: string; rejectionReason: string }) {
    setWorkingId(bookingId);
    try { await request(`/api/admin/space/bookings/${bookingId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(detail) }); await reload(); setLastSavedAt(new Date()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "메모를 저장하지 못했습니다."); } finally { setWorkingId(undefined); }
  }

  async function addBlock(bookingDate: string, timeSlotId: string | null, reason: string) {
    try {
      await request("/api/admin/space/blocked-slots", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookingDate, timeSlotId, reason }) });
      await reload();
      setLastSavedAt(new Date());
    } catch (reason) { setError(reason instanceof Error ? reason.message : "차단을 저장하지 못했습니다."); }
  }
  async function deleteBlock(id: string) {
    try { await request(`/api/admin/space/blocked-slots/${id}`, { method: "DELETE" }); await reload(); setLastSavedAt(new Date()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "차단을 해제하지 못했습니다."); }
  }
  const saveSlot = useCallback(async (slot: SpaceTimeSlot) => {
    try {
      await request(`/api/admin/space/time-slots/${slot.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label: slot.label, startTime: slot.startTime, endTime: slot.endTime, isActive: slot.isActive, displayOrder: slot.displayOrder }) });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "시간대를 저장하지 못했습니다.");
      throw reason;
    }
  }, []);
  const saveGuide = useCallback(async (nextGuide: AdminRentalGuide) => {
    await request("/api/admin/space/guide", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(nextGuide) });
    setGuide(nextGuide);
    setLastSavedAt(new Date());
  }, []);
  const saveReservationSettings = useCallback(async (nextSettings: ReservationSettings) => {
    const result = await request<{ settings: ReservationSettings }>("/api/admin/reservation-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(nextSettings) });
    setReservationSettings(result.settings);
    setLastSavedAt(new Date());
  }, []);
  const mutateClassContent = useCallback(async <T,>(url: string, method: "POST" | "PATCH" | "DELETE", body: unknown): Promise<T> =>
    request<T>(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), []);
  const addSchedule = useCallback((item: Omit<AdminClassScheduleItem, "id">) =>
    mutateClassContent<{ id: string }>("/api/admin/classes/schedule", "POST", item), [mutateClassContent]);
  const updateSchedule = useCallback(async (item: AdminClassScheduleItem) => {
    await mutateClassContent("/api/admin/classes/schedule", "PATCH", item);
  }, [mutateClassContent]);
  const removeSchedule = useCallback(async (id: string) => {
    await mutateClassContent("/api/admin/classes/schedule", "DELETE", { id });
  }, [mutateClassContent]);
  const addDefinition = useCallback((definition: Omit<AdminClassDefinition, "id">) =>
    mutateClassContent<{ id: string }>("/api/admin/classes/definitions", "POST", definition), [mutateClassContent]);
  const updateDefinition = useCallback(async (definition: AdminClassDefinition) => {
    await mutateClassContent("/api/admin/classes/definitions", "PATCH", definition);
  }, [mutateClassContent]);
  const removeDefinition = useCallback(async (id: string) => {
    await mutateClassContent("/api/admin/classes/definitions", "DELETE", { id });
  }, [mutateClassContent]);
  async function analyzeScheduleImage(file: File): Promise<ScheduleImportItem[]> {
    const form = new FormData();
    form.set("image", file);
    return (await request<{ items: ScheduleImportItem[] }>("/api/admin/classes/schedule/import", {
      method: "POST",
      body: form,
    })).items;
  }
  async function applyImportedSchedule(items: ScheduleImportItem[]) {
    await request("/api/admin/classes/schedule", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    await reload(true);
    setLastSavedAt(new Date());
  }
  async function logout() { await request("/api/admin/logout", { method: "POST" }); onLogout(); }
  function downloadBookings() {
    if (!bookings.length) return;
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([buildBookingsCsv(bookings)], { type: "text/csv;charset=utf-8" }));
    link.href = url;
    link.download = `ap-yoga-rental-bookings-${selectedBookingMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }
  const refreshAdminData = useCallback(async () => {
    await reload(true);
    setLastSavedAt(new Date());
  }, [reload]);
  const registerSave = useCallback((section: AdminSaveSection, registration: AdminSaveRegistration) => {
    setSaveRegistrations((current) => current[section]?.dirty === registration.dirty && current[section]?.save === registration.save
      ? current
      : { ...current, [section]: registration });
  }, []);
  const hasUnsavedChanges = Object.values(saveRegistrations).some((registration) => registration?.dirty);
  useEffect(() => {
    if (!shouldWarnBeforeAdminUnload(hasUnsavedChanges)) return undefined;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [hasUnsavedChanges]);
  const saveAllChanges = useCallback(async () => {
    setSavingAll(true);
    setSaveNotice(undefined);
    setError(undefined);
    try {
      const saved = await saveDirtyAdminSections(saveRegistrations);
      if (saved.length) setSaveNotice(allAdminChangesSavedMessage(saved));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "변경사항을 저장하지 못했습니다.");
    } finally { setSavingAll(false); }
  }, [saveRegistrations]);
  const changeAdminView = useCallback((view: AdminView) => {
    setActiveView(view);
    window.history.replaceState(null, "", adminViewHash(view));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return <main className="admin-dashboard">
    <header className="admin-dashboard__header"><a href="/">A.P YOGA</a><div><span>SPACE RENTAL / ADMIN</span><time className="admin-dashboard__save-time">{lastSavedAt ? lastAdminSaveMessage(lastSavedAt) : "마지막 저장: 아직 없음"}</time><button type="button" disabled={!hasUnsavedChanges || savingAll} onClick={() => void saveAllChanges()}>{savingAll ? "전체 저장 중…" : "변경사항 전체 저장"}</button><button type="button" onClick={() => void logout()}>로그아웃</button></div></header>
    <div className="admin-dashboard__workspace">
      <AdminNavigation activeView={activeView} onChange={changeAdminView} />
      <div className="admin-dashboard__content">
        {error && <p className="admin-error" role="alert">{error}<button type="button" onClick={() => setError(undefined)}>닫기</button></p>}
        {saveNotice && <p className="admin-save-notice" role="status">{saveNotice}</p>}

        <AdminPanel view="overview" activeView={activeView}>
          <div className="admin-dashboard__intro"><p className="rental-eyebrow">OPERATIONS</p><h1>공간 대관<br />운영</h1><p>무료 MVP 운영 화면입니다. 수업 예약 시스템은 연결하지 않습니다.</p></div>
          <section className="admin-summary" aria-label="대관 요약">
            <div><span>대기 신청</span><strong>{summary.pending}</strong></div><div><span>오늘 대관</span><strong>{summary.today}</strong></div><div><span>이번 달 운영</span><strong>{summary.month}</strong></div>
          </section>
          <AdminInsights />
        </AdminPanel>

        {shouldShowAdminDashboardLoading(loading, hasLoaded) ? <p className="admin-loading">운영 데이터를 불러오고 있습니다.</p> : <>
          <AdminPanel view="bookings" activeView={activeView}>
            <RentalBookingList bookings={bookings} selectedMonth={selectedBookingMonth} workingId={workingId} onAction={(bookingId, actionName, detail) => void action(bookingId, actionName, detail)} onSaveDetail={(bookingId, detail) => void saveBookingDetail(bookingId, detail)} filters={bookingFilters} onApplyFilters={setBookingFilters} onChangeMonth={setSelectedBookingMonth} onExport={downloadBookings} />
          </AdminPanel>
          <AdminPanel view="rental-calendar" activeView={activeView}>
            <RentalCalendar bookings={calendarBookings} blocks={blocks} slots={slots} onBlock={addBlock} onDeleteBlock={deleteBlock} onSaveSlot={saveSlot} onRefresh={refreshAdminData} onRegisterSave={registerSave} />
          </AdminPanel>
          <AdminPanel view="classes" activeView={activeView}>
            <ScheduleImageImport onAnalyze={analyzeScheduleImage} onApply={applyImportedSchedule} />
            <ClassContentManager
              schedule={schedule}
              definitions={definitions}
              onAddSchedule={addSchedule}
              onSaveSchedule={updateSchedule}
              onDeleteSchedule={removeSchedule}
              onAddDefinition={addDefinition}
              onSaveDefinition={updateDefinition}
              onDeleteDefinition={removeDefinition}
              onRefresh={refreshAdminData}
              onRegisterSave={registerSave}
            />
          </AdminPanel>
          <AdminPanel view="settings" activeView={activeView}>
            <ReservationSettingsManager settings={reservationSettings} onSave={saveReservationSettings} onRegisterSave={registerSave} />
            <RentalGuideManager guide={guide} onSave={saveGuide} onRegisterSave={registerSave} />
            <AdminAuditHistory />
          </AdminPanel>
        </>}
      </div>
    </div>
  </main>;
}
