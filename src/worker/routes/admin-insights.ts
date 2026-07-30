import { getInteractionSummary } from "../analytics";
import type { Env } from "../env";

type AuditLogRow = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details_json: string | null;
  created_at: string;
};

export type AdminAuditLogItem = {
  id: string;
  action: string;
  actionLabel: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
};

const actionLabels: Record<string, string> = {
  booking_approve: "대관 신청 승인",
  booking_reject: "대관 신청 거절",
  booking_cancel: "대관 신청 취소",
  booking_complete: "대관 이용 완료",
  booking_updated: "대관 신청 메모 수정",
  blocked_slot_created: "대관 차단 일정 추가",
  blocked_slot_deleted: "대관 차단 일정 삭제",
  time_slot_updated: "대관 시간대 수정",
  rental_guide_updated: "공간 대관 안내 수정",
  reservation_settings_updated: "네이버 예약 주소 수정",
  class_schedule_item_created: "수업 시간표 추가",
  class_schedule_item_updated: "수업 시간표 수정",
  class_schedule_item_deleted: "수업 시간표 삭제",
  class_definition_created: "수련 소개 추가",
  class_definition_updated: "수련 소개 수정",
  class_definition_deleted: "수련 소개 삭제",
  class_schedule_bulk_replaced: "수업 시간표 일괄 교체",
};

const entityLabels: Record<string, string> = {
  space_booking: "대관 신청",
  space_blocked_slot: "차단 일정",
  space_time_slot: "대관 시간대",
  space_rental_guide: "공간 안내",
  reservation_settings: "예약 설정",
  class_schedule_item: "수업 시간표",
  class_definition: "수련 소개",
  class_schedule: "주간 시간표",
};

const weekdayLabels = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일", "일요일"];

function detailsRecord(value: string | null): Record<string, unknown> {
  try {
    const parsed: unknown = value ? JSON.parse(value) : {};
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

function shortText(value: unknown, maximum = 80): string | undefined {
  if (typeof value !== "string" || value.trim().length === 0) return undefined;
  return value.trim().slice(0, maximum);
}

function auditSummary(action: string, details: Record<string, unknown>): string {
  if (action.startsWith("booking_")) {
    const statusLabels: Record<string, string> = {
      approved: "승인",
      rejected: "거절",
      cancelled: "취소",
      completed: "완료",
    };
    const status = typeof details.status === "string" ? statusLabels[details.status] : undefined;
    return status ? `상태: ${status}` : action === "booking_updated" ? "내부 메모 변경" : "신청 상태 변경";
  }
  if (action === "blocked_slot_created") {
    return [shortText(details.bookingDate), shortText(details.timeSlotId)].filter(Boolean).join(" · ") || "차단 일정 추가";
  }
  if (action === "blocked_slot_deleted") return "차단 일정 삭제";
  if (action === "time_slot_updated") {
    return [shortText(details.label), shortText(details.startTime), shortText(details.endTime)].filter(Boolean).join(" · ") || "시간대 설정 변경";
  }
  if (action === "rental_guide_updated") return "공간 안내 내용 변경";
  if (action === "reservation_settings_updated") return "네이버 예약 연결 주소 변경";
  if (action === "class_schedule_bulk_replaced") {
    return typeof details.itemCount === "number" ? `${details.itemCount}개 일정 반영` : "주간 시간표 교체";
  }
  if (action.startsWith("class_schedule_item_")) {
    const weekday = typeof details.weekday === "number" ? weekdayLabels[details.weekday] : undefined;
    return [weekday, shortText(details.startTime), shortText(details.title)].filter(Boolean).join(" · ") || "수업 일정 변경";
  }
  if (action.startsWith("class_definition_")) {
    return shortText(details.name) ?? "수련 소개 변경";
  }
  return "관리자 설정 변경";
}

export function auditLogItemFromRow(row: AuditLogRow): AdminAuditLogItem {
  const details = detailsRecord(row.details_json);
  return {
    id: row.id,
    action: row.action,
    actionLabel: actionLabels[row.action] ?? "관리자 변경",
    entityType: entityLabels[row.entity_type] ?? row.entity_type,
    entityId: row.entity_id,
    summary: auditSummary(row.action, details),
    createdAt: row.created_at,
  };
}

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

function validBefore(value: string | null): value is string {
  return value !== null && value.length <= 40 && !Number.isNaN(Date.parse(value));
}

export async function handleAdminInsightsRequest(request: Request, env: Env): Promise<Response | undefined> {
  const url = new URL(request.url);
  if (request.method === "GET" && url.pathname === "/api/admin/analytics") {
    return json(await getInteractionSummary(env.DB));
  }
  if (request.method !== "GET" || url.pathname !== "/api/admin/audit-logs") return undefined;
  const limitValue = url.searchParams.get("limit");
  const parsedLimit = limitValue === null ? 50 : Number(limitValue);
  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) return json({ error: "Invalid limit" }, 400);
  const before = url.searchParams.get("before");
  if (before !== null && !validBefore(before)) return json({ error: "Invalid cursor" }, 400);
  const where = before ? " WHERE created_at < datetime(?)" : "";
  const result = await env.DB.prepare(
    `SELECT id, action, entity_type, entity_id, details_json, created_at
     FROM audit_logs${where}
     ORDER BY created_at DESC, id DESC
     LIMIT ?`,
  ).bind(...(before ? [before, parsedLimit + 1] : [parsedLimit + 1])).all<AuditLogRow>();
  const hasMore = result.results.length > parsedLimit;
  const items = result.results.slice(0, parsedLimit).map(auditLogItemFromRow);
  return json({
    items,
    nextBefore: hasMore ? items.at(-1)?.createdAt : undefined,
  });
}
