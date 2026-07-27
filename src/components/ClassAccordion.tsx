import { useState } from "react";
import { studioPlaceholder } from "../content/siteContent";
import type { PublicClassContent } from "../features/classes/public-class-content";

type ClassAccordionProps = {
  onClassNotice: () => void;
  content: PublicClassContent;
};

export function ClassAccordion({ content, onClassNotice }: ClassAccordionProps) {
  const [activeClass, setActiveClass] = useState(0);

  return (
    <section id="classes" className="classes-section" aria-labelledby="classes-title">
      <div className="classes-section__copy">
        <p className="section-index">03 / CLASSES</p>
        <h2 id="classes-title">Move with attention.</h2>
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
        <button type="button" className="text-link class-notice-link" onClick={onClassNotice}>
          BOOK A CLASS <span aria-hidden="true">↗</span>
        </button>
      </div>
      <div className="classes-section__images">
        <div className="classes-section__image classes-section__image--primary">
          <img src={studioPlaceholder} alt="임시 A.P YOGA 스튜디오 이미지 — 수업 사진은 추후 교체 예정" />
        </div>
        <div className="classes-section__image classes-section__image--secondary">
          <img src={studioPlaceholder} alt="임시 A.P YOGA 스튜디오 이미지 — 수업 사진은 추후 교체 예정" />
        </div>
      </div>
    </section>
  );
}
