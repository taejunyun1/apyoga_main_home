import { useState } from "react";
import { landingImages } from "../content/siteContent";
import type { PublicClassContent } from "../features/classes/public-class-content";
import { defaultNaverReservationUrl } from "../features/public/reservation-settings";

type ClassAccordionProps = {
  content: PublicClassContent;
};

export function ClassAccordion({ content }: ClassAccordionProps) {
  const [activeClass, setActiveClass] = useState(0);

  return (
    <section id="classes" className="classes-section" aria-labelledby="classes-title">
      <div className="classes-section__copy">
        <p className="section-index">03 / CLASSES</p>
        <h2 id="classes-title">몸의<br/>감각을<br/>깨우는 시간</h2>
        <div className="class-accordion">
          {content.definitions.map((classDetail, index) => {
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
<a
  className="text-link class-notice-link"
  href={defaultNaverReservationUrl}
  target="_blank"
  rel="noreferrer"
>
  BOOK A CLASS <span aria-hidden="true">↗</span>
</a>
      </div>
      <div className="classes-section__images">
        {landingImages.classes.map((image, index) => (
          <figure className={`classes-section__image classes-section__image--${index + 1}`} key={image}>
            <img src={image} alt={`A.P YOGA 스튜디오의 수련 공간 ${index + 1}`} loading="lazy" />
          </figure>
        ))}
      </div>
    </section>
  );
}
