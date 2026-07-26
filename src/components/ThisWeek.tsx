import { weeklySchedule } from "../content/siteContent";

export function ThisWeek() {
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
        {weeklySchedule.map((entry) => (
          <article className="week-day" role="listitem" key={entry.day}>
            <h3>{entry.day}</h3>
            <p>{entry.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
