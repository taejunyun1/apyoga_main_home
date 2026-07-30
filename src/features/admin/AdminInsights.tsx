import { useCallback, useEffect, useState } from "react";
import type {
  InteractionEventName,
  InteractionSummary,
} from "../../worker/analytics";
import type { AdminAuditLogItem } from "../../worker/routes/admin-insights";

type AuditLogResponse = {
  items: AdminAuditLogItem[];
  nextBefore?: string;
};

export const insightCardDefinitions: Array<{
  eventName: InteractionEventName;
  label: string;
}> = [
  { eventName: "naver_reservation", label: "네이버 예약" },
  { eventName: "full_schedule", label: "전체 시간표" },
  { eventName: "naver_map", label: "지도" },
];

const sourceLabels: Record<string, string> = {
  header: "상단",
  start_here: "시작 안내",
  weekly_schedule: "주간 일정",
  studio_location: "스튜디오 위치",
};

export function sourceLabel(source: string): string {
  return sourceLabels[source] ?? source;
}

export function formatAuditLogTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return "시간 정보 없음";
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

async function adminInsightsRequest<T>(url: string): Promise<T> {
  const response = await fetch(url, { credentials: "same-origin" });
  if (!response.ok) throw new Error("운영 데이터를 불러오지 못했습니다.");
  return response.json() as Promise<T>;
}

export function AdminInsights() {
  const [analytics, setAnalytics] = useState<InteractionSummary>();
  const [analyticsError, setAnalyticsError] = useState<string>();
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    setAnalyticsError(undefined);
    try {
      setAnalytics(await adminInsightsRequest<InteractionSummary>("/api/admin/analytics"));
    } catch (reason) {
      setAnalyticsError(reason instanceof Error ? reason.message : "방문 행동을 불러오지 못했습니다.");
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  useEffect(() => { void loadAnalytics(); }, [loadAnalytics]);

  return <section className="admin-insights" aria-labelledby="admin-insights-title">
    <div className="admin-section-heading">
      <div><p className="rental-eyebrow">VISITOR ACTIONS</p><h2 id="admin-insights-title">방문 행동</h2></div>
      <p>개인정보 없이 최근 클릭 수만 집계합니다.</p>
    </div>
    {analyticsError ? <p className="admin-insights__error" role="alert">{analyticsError}<button type="button" onClick={() => void loadAnalytics()}>다시 불러오기</button></p> : (
      <div className="admin-insights__cards" aria-busy={analyticsLoading}>
        {insightCardDefinitions.map(({ eventName, label }) => {
          const metric = analytics?.events[eventName];
          return <article key={eventName}>
            <span>{label}</span>
            <strong>{metric?.thirtyDays ?? "—"}</strong>
            <small>최근 30일</small>
            <dl>
              <div><dt>오늘</dt><dd>{metric?.today ?? "—"}</dd></div>
              <div><dt>7일</dt><dd>{metric?.sevenDays ?? "—"}</dd></div>
              {Object.entries(metric?.sources ?? {}).map(([source, count]) => (
                <div key={source}><dt>{sourceLabel(source)}</dt><dd>{count}</dd></div>
              ))}
            </dl>
          </article>;
        })}
      </div>
    )}
  </section>;
}

export function AdminAuditHistory() {
  const [items, setItems] = useState<AdminAuditLogItem[]>([]);
  const [nextBefore, setNextBefore] = useState<string>();
  const [auditError, setAuditError] = useState<string>();
  const [auditLoading, setAuditLoading] = useState(true);

  const loadAuditLogs = useCallback(async (before?: string) => {
    setAuditLoading(true);
    setAuditError(undefined);
    try {
      const url = before
        ? `/api/admin/audit-logs?limit=50&before=${encodeURIComponent(before)}`
        : "/api/admin/audit-logs?limit=50";
      const payload = await adminInsightsRequest<AuditLogResponse>(url);
      setItems((current) => before ? [...current, ...payload.items] : payload.items);
      setNextBefore(payload.nextBefore);
    } catch (reason) {
      setAuditError(reason instanceof Error ? reason.message : "변경 이력을 불러오지 못했습니다.");
    } finally {
      setAuditLoading(false);
    }
  }, []);

  useEffect(() => { void loadAuditLogs(); }, [loadAuditLogs]);

  return <section className="admin-audit" aria-labelledby="admin-audit-title">
    <div className="admin-section-heading">
      <div><p className="rental-eyebrow">CHANGE HISTORY</p><h2 id="admin-audit-title">변경 이력</h2></div>
      <p>관리자 화면에서 저장한 최근 변경을 확인합니다.</p>
    </div>
    {auditError && <p className="admin-insights__error" role="alert">{auditError}<button type="button" onClick={() => void loadAuditLogs(nextBefore)}>다시 불러오기</button></p>}
    <div className="admin-audit__rows" aria-busy={auditLoading}>
      {items.map((item) => <article key={item.id}>
        <time dateTime={item.createdAt}>{formatAuditLogTime(item.createdAt)}</time>
        <strong>{item.actionLabel}</strong>
        <span>{item.entityType}</span>
        <p>{item.summary}</p>
      </article>)}
      {!auditLoading && !auditError && items.length === 0 && <p className="admin-empty">아직 기록된 변경이 없습니다.</p>}
    </div>
    {nextBefore && <button className="admin-audit__more" type="button" disabled={auditLoading} onClick={() => void loadAuditLogs(nextBefore)}>
      {auditLoading ? "불러오는 중…" : "더 보기"}
    </button>}
  </section>;
}
