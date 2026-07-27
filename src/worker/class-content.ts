import type { ClassDefinition, ClassScheduleItem } from "../types";

interface ScheduleRow {
  id: string;
  weekday: number;
  start_time: string | null;
  title: string;
  display_order: number;
}

interface DefinitionRow {
  id: string;
  name: string;
  summary: string;
  display_order: number;
}

export async function getPublicClassContent(db: D1Database): Promise<{ week: { weekday: number; items: ClassScheduleItem[] }[]; definitions: ClassDefinition[] }> {
  const [schedule, definitions] = await Promise.all([
    db.prepare("SELECT id, weekday, start_time, title, display_order FROM class_schedule_items WHERE is_active = 1 ORDER BY weekday, display_order, id").bind().all<ScheduleRow>(),
    db.prepare("SELECT id, name, summary, display_order FROM class_definitions WHERE is_active = 1 ORDER BY display_order, id").bind().all<DefinitionRow>(),
  ]);
  const week = Array.from({ length: 7 }, (_, weekday) => ({ weekday, items: [] as ClassScheduleItem[] }));
  for (const row of schedule.results) week[row.weekday]?.items.push({ id: row.id, startTime: row.start_time, title: row.title, displayOrder: row.display_order });
  return {
    week,
    definitions: definitions.results.map((row) => ({ id: row.id, name: row.name, summary: row.summary, displayOrder: row.display_order })),
  };
}
