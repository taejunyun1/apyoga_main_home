import { useState } from "react";
import { classDetails } from "../content/siteContent";

type ClassAccordionProps = {
  onClassNotice: () => void;
};

export function ClassAccordion({ onClassNotice }: ClassAccordionProps) {
  const [activeClass, setActiveClass] = useState(0);

  return (
    <section id="classes" className="classes-section" aria-labelledby="classes-title">
      <div className="classes-section__copy">
        <p className="section-index">03 / CLASSES</p>
        <h2 id="classes-title">Move with attention.</h2>
        <div className="class-accordion">
          {classDetails.map((classDetail, index) => {
            const isActive = activeClass === index;
            return (
              <article className="class-accordion__item" key={classDetail.name}>
                <button
                  type="button"
                  aria-expanded={isActive}
                  aria-controls={`class-detail-${index}`}
                  onClick={() => setActiveClass(isActive ? -1 : index)}
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {classDetail.name}
                  <b aria-hidden="true">{isActive ? "−" : "+"}</b>
                </button>
                <div id={`class-detail-${index}`} className={isActive ? "is-open" : undefined} hidden={!isActive}>
                  <p>{classDetail.summary}</p>
                </div>
              </article>
            );
          })}
        </div>
        <button type="button" className="text-link class-notice-link" onClick={onClassNotice}>
          BOOK A CLASS <span aria-hidden="true">↗</span>
        </button>
      </div>
      <div className="classes-section__images" aria-label="A.P YOGA class image placeholders">
        <div className="classes-section__image classes-section__image--primary media-fallback" role="img" aria-label="Class image placeholder">
          <span>ATTENTION</span>
        </div>
        <div className="classes-section__image classes-section__image--secondary media-fallback" role="img" aria-label="Class image placeholder">
          <span>BREATH</span>
        </div>
      </div>
    </section>
  );
}
