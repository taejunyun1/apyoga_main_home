import { useEffect, useState } from "react";
import { classDetails, weeklySchedule } from "../../content/siteContent";
import type { ClassDefinition, ClassScheduleItem } from "../../types";

export type PublicScheduleDay = {
  weekday: number;
  day: string;
  items: ClassScheduleItem[];
};

export type PublicClassContent = {
  week: PublicScheduleDay[];
  definitions: ClassDefinition[];
};

export type ClassDefinitionSchedule = {
  day: string;
  times: string[];
};

export const staticPublicClassContent: PublicClassContent = {
  week: weeklySchedule.map((entry, weekday) => ({
    weekday,
    day: entry.day,
    items: [{ id: `static-${entry.day.toLowerCase()}`, startTime: null, title: entry.detail, displayOrder: 0 }],
  })),
  definitions: classDetails.map((detail, displayOrder) => ({
    id: `static-${detail.name.toLowerCase()}`,
    name: detail.name,
    summary: detail.summary,
    displayOrder,
  })),
};

type ScheduleItemInput = Pick<ClassScheduleItem, "startTime" | "title">;
type PublicContentRequest = (input: RequestInfo | URL) => Promise<Response>;

export function formatScheduleItems(items: ScheduleItemInput[]): string {
  return items
    .map(({ startTime, title }) => [startTime, title].filter(Boolean).join(" "))
    .join("\n");
}

const koreanWeekdayLabels = ["월", "화", "수", "목", "금", "토", "일"] as const;

function getKoreanClassKey(value: string): string {
  return value.match(/[가-힣]+/g)?.join("") ?? value.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
}

function scheduleItemMatchesDefinition(itemTitle: string, definitionName: string): boolean {
  const itemKey = getKoreanClassKey(itemTitle);
  const definitionKey = getKoreanClassKey(definitionName);
  if (!itemKey || !definitionKey) return false;
  if (definitionKey === "인") return itemKey.startsWith("인");
  return itemKey.includes(definitionKey) || definitionKey.includes(itemKey);
}

export function getClassDefinitionSchedule(
  definition: ClassDefinition,
  week: PublicScheduleDay[],
): ClassDefinitionSchedule[] {
  return week.flatMap((entry) => {
    const times = entry.items
      .filter((item) => scheduleItemMatchesDefinition(item.title, definition.name))
      .map((item) => item.startTime)
      .filter((time): time is string => Boolean(time))
      .filter((time, index, values) => values.indexOf(time) === index);

    if (times.length === 0) return [];
    return [{
      day: koreanWeekdayLabels[entry.weekday] ?? entry.day,
      times,
    }];
  });
}

function isScheduleItem(value: unknown): value is ClassScheduleItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string"
    && (typeof item.startTime === "string" || item.startTime === null)
    && typeof item.title === "string"
    && typeof item.displayOrder === "number";
}

function isClassDefinition(value: unknown): value is ClassDefinition {
  if (!value || typeof value !== "object") return false;
  const definition = value as Record<string, unknown>;
  return typeof definition.id === "string"
    && typeof definition.name === "string"
    && typeof definition.summary === "string"
    && typeof definition.displayOrder === "number";
}

function parsePublicClassContent(value: unknown): PublicClassContent | null {
  if (!value || typeof value !== "object") return null;
  const content = value as Record<string, unknown>;
  if (!Array.isArray(content.week) || !Array.isArray(content.definitions) || content.week.length !== 7) return null;

  const week = content.week.map((entry) => {
    if (!entry || typeof entry !== "object") return null;
    const day = entry as Record<string, unknown>;
    if (typeof day.weekday !== "number" || day.weekday < 0 || day.weekday > 6 || !Array.isArray(day.items) || !day.items.every(isScheduleItem)) return null;
    return {
      weekday: day.weekday,
      day: typeof day.day === "string" ? day.day : weeklySchedule[day.weekday].day,
      items: day.items,
    };
  });

  if (week.some((entry) => entry === null) || new Set(week.map((entry) => entry?.weekday)).size !== 7 || !content.definitions.every(isClassDefinition)) return null;
  return { week: week as PublicScheduleDay[], definitions: content.definitions };
}

export async function loadPublicClassContent(request: PublicContentRequest = fetch): Promise<PublicClassContent> {
  try {
    const response = await request("/api/classes/content");
    if (!response.ok) return staticPublicClassContent;
    return parsePublicClassContent(await response.json()) ?? staticPublicClassContent;
  } catch {
    return staticPublicClassContent;
  }
}

export function createPublicClassContentRequestDedupe(
  request: () => Promise<PublicClassContent> = loadPublicClassContent,
) {
  let activeRequest: Promise<PublicClassContent> | undefined;
  let lease = 0;

  return {
    acquire() {
      lease += 1;
      activeRequest ??= request();
      return activeRequest;
    },
    release() {
      const releasedLease = lease;
      queueMicrotask(() => {
        if (lease === releasedLease) activeRequest = undefined;
      });
    },
  };
}

export function usePublicClassContent(enabled = true): PublicClassContent {
  const [content, setContent] = useState<PublicClassContent>(staticPublicClassContent);
  const requestDedupe = useState(createPublicClassContentRequestDedupe)[0];

  useEffect(() => {
    if (!enabled) {
      setContent(staticPublicClassContent);
      return;
    }

    let mounted = true;
    void requestDedupe.acquire().then((nextContent) => {
      if (mounted) setContent(nextContent);
    });

    return () => {
      mounted = false;
      setContent(staticPublicClassContent);
      requestDedupe.release();
    };
  }, [enabled, requestDedupe]);

  return content;
}
