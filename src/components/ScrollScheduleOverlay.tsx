import type { RefObject } from "react";
import { formatScheduleItems } from "../features/classes/public-class-content";
import type { PublicClassContent } from "../features/classes/public-class-content";
import { trackInteraction } from "../features/public/interaction-tracking";

export const scheduleOverlayId = "schedule";
export const scheduleOverlayActions = ["openFullSchedule"] as const;

export function getCurrentMonthLabel(now: Date): string {
  return now.toLocaleString("en-US", { month: "long" }).toUpperCase();
}

type ScrollScheduleOverlayProps = {
  content: PublicClassContent;
  onOpenFullSchedule: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
};

export function ScrollScheduleOverlay({ content, onOpenFullSchedule, triggerRef }: ScrollScheduleOverlayProps) {
  const monthLabel = getCurrentMonthLabel(new Date());

  return (
    <section id={scheduleOverlayId} className="scroll-schedule-overlay" aria-labelledby="scroll-schedule-title">
      <div className="scroll-schedule-overlay__topline">
        <p>01 / THIS WEEK</p>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            trackInteraction("full_schedule", "weekly_schedule");
            onOpenFullSchedule();
          }}
        >
          VIEW FULL SCHEDULE ↗
        </button>
      </div>
      <h2 id="scroll-schedule-title">{monthLabel}</h2>
      <div className="scroll-schedule-overlay__grid" role="list" aria-label="이번 달 수업 안내">
        {content.week.map((entry) => (
          <article key={entry.day} role="listitem">
            <h3>{entry.day}</h3>
            {entry.items.length > 0
              ? <p className="schedule-content">{formatScheduleItems(entry.items)}</p>
              : <p className="schedule-content">수업 안내 없음</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
