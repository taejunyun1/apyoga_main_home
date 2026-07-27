import { formatScheduleItems } from "../features/classes/public-class-content";
import type { PublicClassContent } from "../features/classes/public-class-content";

type ThisWeekProps = { content: PublicClassContent };

export function ThisWeek({ content }: ThisWeekProps) {
  return (
    <section id="schedule" className="week-section" aria-labelledby="week-title">
      <div className="section-topline">
        <p>01 / THIS WEEK</p>
        <p>CLASS INFORMATION</p>
      </div>
      <div className="week-section__heading">
        <h2 id="week-title">This Week</h2>
        <p>For the latest practice notes, visit our Instagram.</p>
      </div>
      <div className="week-section__grid" role="list" aria-label="This week at A.P YOGA">
        {content.week.map((entry) => (
          <article className="week-day" role="listitem" key={entry.day}>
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
