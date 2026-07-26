import { weeklySchedule } from "../content/siteContent";

export const scheduleOverlayId = "schedule";

export function ScrollScheduleOverlay() {
  return (
    <section id={scheduleOverlayId} className="scroll-schedule-overlay" aria-labelledby="scroll-schedule-title">
      <div className="scroll-schedule-overlay__topline">
        <p>01 / THIS WEEK</p>
        <a href="#schedule">VIEW FULL SCHEDULE ↗</a>
      </div>
      <h2 id="scroll-schedule-title">This Week</h2>
      <div className="scroll-schedule-overlay__grid" role="list" aria-label="이번 주 수업 안내">
        {weeklySchedule.map((entry) => (
          <article key={entry.day} role="listitem">
            <h3>{entry.day}</h3>
            <p>{entry.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
