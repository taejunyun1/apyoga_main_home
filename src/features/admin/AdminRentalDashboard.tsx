import { useEffect, useMemo, useState } from "react";
import type { SpaceTimeSlot } from "../../types";
import {
  ClassContentManager,
  type AdminClassDefinition,
  type AdminClassScheduleItem,
} from "./ClassContentManager";
import { RentalBookingList, type AdminBooking } from "./RentalBookingList";
import { RentalCalendar, type AdminBlockedSlot } from "./RentalCalendar";
import { ScheduleImageImport, type ScheduleImportItem } from "./ScheduleImageImport";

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

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { credentials: "same-origin", ...options });
  if (!response.ok) throw new Error("관리자 데이터를 저장하지 못했습니다.");
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

type AdminRentalDashboardProps = { onLogout: () => void };

export function AdminRentalDashboard({ onLogout }: AdminRentalDashboardProps) {
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [blocks, setBlocks] = useState<AdminBlockedSlot[]>([]);
  const [slots, setSlots] = useState<SpaceTimeSlot[]>([]);
  const [schedule, setSchedule] = useState<AdminClassScheduleItem[]>([]);
  const [definitions, setDefinitions] = useState<AdminClassDefinition[]>([]);
  const [workingId, setWorkingId] = useState<string>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);

  const reload = async (throwOnError = false) => {
    setLoading(true);
    setError(undefined);
    try {
      const [bookingData, blockData, slotData, scheduleData, definitionData] = await Promise.all([
        request<{ bookings: AdminBooking[] }>("/api/admin/space/bookings"),
        request<{ blockedSlots: AdminBlockedSlot[] }>("/api/admin/space/blocked-slots"),
        request<{ slots: Array<SpaceTimeSlot & { start_time?: string; end_time?: string; is_active?: number; display_order?: number }> }>("/api/admin/space/time-slots"),
        request<{ schedule: Array<{ id: string; weekday: number; start_time: string | null; title: string; display_order: number; is_active: number }> }>("/api/admin/classes/schedule"),
        request<{ definitions: Array<{ id: string; name: string; summary: string; display_order: number; is_active: number }> }>("/api/admin/classes/definitions"),
      ]);
      setBookings(bookingData.bookings ?? []);
      setBlocks(blockData.blockedSlots ?? []);
      setSlots((slotData.slots ?? []).map((slot) => ({
        ...slot,
        startTime: slot.startTime ?? slot.start_time ?? "",
        endTime: slot.endTime ?? slot.end_time ?? "",
        isActive: slot.isActive ?? Boolean(slot.is_active),
        displayOrder: slot.displayOrder ?? slot.display_order ?? 0,
      })));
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
  };

  useEffect(() => { void reload(); }, []);

  const today = seoulToday();
  const monthPrefix = today.slice(0, 7);
  const summary = useMemo(() => ({
    pending: bookings.filter((booking) => booking.status === "pending").length,
    today: bookings.filter((booking) => booking.booking_date === today && (booking.status === "pending" || booking.status === "approved")).length,
    month: bookings.filter((booking) => booking.booking_date.startsWith(monthPrefix) && (booking.status === "pending" || booking.status === "approved")).length,
  }), [bookings, monthPrefix, today]);

  async function action(bookingId: string, actionName: "approve" | "reject" | "cancel" | "complete") {
    setWorkingId(bookingId);
    try {
      await request(`/api/admin/space/bookings/${bookingId}/${actionName}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "상태를 변경하지 못했습니다."); }
    finally { setWorkingId(undefined); }
  }

  async function addBlock(bookingDate: string, timeSlotId: string | null, reason: string) {
    try {
      await request("/api/admin/space/blocked-slots", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookingDate, timeSlotId, reason }) });
      await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "차단을 저장하지 못했습니다."); }
  }
  async function deleteBlock(id: string) {
    try { await request(`/api/admin/space/blocked-slots/${id}`, { method: "DELETE" }); await reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "차단을 해제하지 못했습니다."); }
  }
  async function saveSlot(slot: SpaceTimeSlot) {
    try {
      await request(`/api/admin/space/time-slots/${slot.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label: slot.label, startTime: slot.startTime, endTime: slot.endTime, isActive: slot.isActive, displayOrder: slot.displayOrder }) });
      await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "시간대를 저장하지 못했습니다."); }
  }
  async function mutateClassContent(url: string, method: "POST" | "PATCH" | "DELETE", body: unknown) {
    await reloadAfterAdminClassMutation(
      () => request(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      () => reload(true),
    );
  }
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
  }
  async function logout() { await request("/api/admin/logout", { method: "POST" }); onLogout(); }

  return <main className="admin-dashboard">
    <header className="admin-dashboard__header"><a href="/">A.P YOGA</a><div><span>SPACE RENTAL / ADMIN</span><button type="button" onClick={() => void logout()}>로그아웃</button></div></header>
    <div className="admin-dashboard__intro"><p className="rental-eyebrow">OPERATIONS</p><h1>공간 대관<br />운영</h1><p>무료 MVP 운영 화면입니다. 수업 예약 시스템은 연결하지 않습니다.</p></div>
    {error && <p className="admin-error" role="alert">{error}<button type="button" onClick={() => setError(undefined)}>닫기</button></p>}
    <section className="admin-summary" aria-label="대관 요약">
      <div><span>대기 신청</span><strong>{summary.pending}</strong></div><div><span>오늘 대관</span><strong>{summary.today}</strong></div><div><span>이번 달 운영</span><strong>{summary.month}</strong></div>
    </section>
    {shouldShowAdminDashboardLoading(loading, hasLoaded) ? <p className="admin-loading">운영 데이터를 불러오고 있습니다.</p> : <>
      <RentalBookingList bookings={bookings} workingId={workingId} onAction={(bookingId, actionName) => void action(bookingId, actionName)} />
      <RentalCalendar bookings={bookings} blocks={blocks} slots={slots} onBlock={addBlock} onDeleteBlock={deleteBlock} onSaveSlot={saveSlot} />
      <ScheduleImageImport onAnalyze={analyzeScheduleImage} onApply={applyImportedSchedule} />
      <ClassContentManager
        schedule={schedule}
        definitions={definitions}
        onAddSchedule={(item) => mutateClassContent("/api/admin/classes/schedule", "POST", item)}
        onSaveSchedule={(item) => mutateClassContent("/api/admin/classes/schedule", "PATCH", item)}
        onDeleteSchedule={(id) => mutateClassContent("/api/admin/classes/schedule", "DELETE", { id })}
        onAddDefinition={(definition) => mutateClassContent("/api/admin/classes/definitions", "POST", definition)}
        onSaveDefinition={(definition) => mutateClassContent("/api/admin/classes/definitions", "PATCH", definition)}
        onDeleteDefinition={(id) => mutateClassContent("/api/admin/classes/definitions", "DELETE", { id })}
      />
    </>}
  </main>;
}
