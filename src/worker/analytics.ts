export const interactionEventSources = {
  naver_reservation: ["header", "start_here"],
  full_schedule: ["weekly_schedule", "start_here"],
  naver_map: ["studio_location"],
} as const;

export type InteractionEventName = keyof typeof interactionEventSources;

export type InteractionEvent = {
  eventName: InteractionEventName;
  eventSource: string;
};

export type InteractionMetric = {
  today: number;
  sevenDays: number;
  thirtyDays: number;
  sources: Record<string, number>;
};

export type InteractionSummary = {
  generatedAt: string;
  events: Record<InteractionEventName, InteractionMetric>;
};

type TotalsRow = {
  event_name: InteractionEventName;
  today_count: number;
  seven_day_count: number;
  thirty_day_count: number;
};

type SourceRow = {
  event_name: InteractionEventName;
  event_source: string;
  event_count: number;
};

const eventNames = Object.keys(interactionEventSources) as InteractionEventName[];

export function parseInteractionEvent(value: unknown): InteractionEvent | null {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (entries.length !== 2) return null;
  const { eventName, eventSource } = value as Record<string, unknown>;
  if (typeof eventName !== "string" || typeof eventSource !== "string") return null;
  if (!Object.prototype.hasOwnProperty.call(interactionEventSources, eventName)) return null;
  const allowedSources = interactionEventSources[eventName as InteractionEventName] as readonly string[];
  if (!allowedSources.includes(eventSource)) return null;
  return { eventName: eventName as InteractionEventName, eventSource };
}

export function analyticsWindowStart(now: Date, days: number): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((item) => item.type === type)?.value);
  const seoulMidnightUtc = Date.UTC(part("year"), part("month") - 1, part("day")) - 9 * 60 * 60 * 1000;
  return new Date(seoulMidnightUtc - Math.max(0, days - 1) * 24 * 60 * 60 * 1000).toISOString();
}

export async function recordInteractionEvent(db: D1Database, event: InteractionEvent): Promise<void> {
  await db.prepare(
    "INSERT INTO interaction_events (id, event_name, event_source) VALUES (?, ?, ?)",
  ).bind(crypto.randomUUID(), event.eventName, event.eventSource).run();
}

function emptySummary(now: Date): InteractionSummary {
  return {
    generatedAt: now.toISOString(),
    events: Object.fromEntries(eventNames.map((eventName) => [
      eventName,
      {
        today: 0,
        sevenDays: 0,
        thirtyDays: 0,
        sources: Object.fromEntries(interactionEventSources[eventName].map((source) => [source, 0])),
      },
    ])) as Record<InteractionEventName, InteractionMetric>,
  };
}

export async function getInteractionSummary(db: D1Database, now = new Date()): Promise<InteractionSummary> {
  const today = analyticsWindowStart(now, 1);
  const sevenDays = analyticsWindowStart(now, 7);
  const thirtyDays = analyticsWindowStart(now, 30);
  const [totals, sources] = await Promise.all([
    db.prepare(
      `SELECT event_name,
        SUM(CASE WHEN created_at >= datetime(?) THEN 1 ELSE 0 END) AS today_count,
        SUM(CASE WHEN created_at >= datetime(?) THEN 1 ELSE 0 END) AS seven_day_count,
        COUNT(*) AS thirty_day_count
       FROM interaction_events
       WHERE created_at >= datetime(?)
       GROUP BY event_name`,
    ).bind(today, sevenDays, thirtyDays).all<TotalsRow>(),
    db.prepare(
      `SELECT event_name, event_source, COUNT(*) AS event_count
       FROM interaction_events
       WHERE created_at >= datetime(?)
       GROUP BY event_name, event_source`,
    ).bind(thirtyDays).all<SourceRow>(),
  ]);
  const summary = emptySummary(now);
  for (const row of totals.results) {
    if (!summary.events[row.event_name]) continue;
    summary.events[row.event_name].today = Number(row.today_count);
    summary.events[row.event_name].sevenDays = Number(row.seven_day_count);
    summary.events[row.event_name].thirtyDays = Number(row.thirty_day_count);
  }
  for (const row of sources.results) {
    const event = summary.events[row.event_name];
    if (!event || !Object.prototype.hasOwnProperty.call(event.sources, row.event_source)) continue;
    event.sources[row.event_source] = Number(row.event_count);
  }
  return summary;
}
