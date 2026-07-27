import { formatScheduleItems } from "../features/classes/public-class-content";
import type { PublicClassContent } from "../features/classes/public-class-content";

export const scheduleOverlayId = "schedule";

type ScrollScheduleOverlayProps = { content: PublicClassContent };

export function ScrollScheduleOverlay({ content }: ScrollScheduleOverlayProps) {
  return (
    <section id={scheduleOverlayId} className="scroll-schedule-overlay" aria-labelledby="scroll-schedule-title">
      <div className="scroll-schedule-overlay__topline">
        <p>01 / THIS WEEK</p>
        <a href="#schedule">VIEW FULL SCHEDULE ↗</a>
      </div>
      <h2 id="scroll-schedule-title">This Week</h2>
      <div className="scroll-schedule-overlay__grid" role="list" aria-label="이번 주 수업 안내">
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
