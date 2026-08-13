import { useState, type RefObject } from "react";
import { landingImages } from "../content/siteContent";
import {
  getClassDefinitionSchedule,
  type PublicClassContent,
} from "../features/classes/public-class-content";
import { defaultNaverReservationUrl } from "../features/public/reservation-settings";
import { trackInteraction } from "../features/public/interaction-tracking";

export const startHereSectionId = "start-here";
export const startHereActions = ["openSchedule", "toggleClassPreview", "openNaverReservation"] as const;
export const naverReservationUrl = defaultNaverReservationUrl;

type StartHereSectionProps = {
  content: PublicClassContent;
  reservationUrl: string;
  onOpenSchedule: () => void;
  scheduleTriggerRef: RefObject<HTMLButtonElement | null>;
};

export function toggleExpandedClass(currentId: string | null, selectedId: string): string | null {
  return currentId === selectedId ? null : selectedId;
}

export function StartHereSection({ content, reservationUrl, onOpenSchedule, scheduleTriggerRef }: StartHereSectionProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [expandedClassId, setExpandedClassId] = useState<string | null>(null);

  return (
    <section id={startHereSectionId} className="start-here" aria-labelledby="start-here-title">
      <div className="start-here__intro">
        <div className="start-here__copy">
          <p className="section-index">03 / START HERE</p>
          <h2 id="start-here-title">오늘의<br />수련을<br />선택하세요</h2>
          <p>처음이어도 괜찮아요. 현재 수업을 확인하고, 내 몸에 맞는 수련을 살펴본 뒤 편하게 예약해요.</p>
        </div>
        <figure className="start-here__image">
          <img src={landingImages.studio} alt="광주 문화전당역 인근 A.P YOGA 원데이 요가 수련 공간" loading="lazy" />
          <figcaption>AP<br />YOGA</figcaption>
        </figure>
      </div>
      <div className="start-here__flow">
        <button
          ref={scheduleTriggerRef}
          type="button"
          className="start-here__card"
          onClick={() => {
            trackInteraction("full_schedule", "start_here");
            onOpenSchedule();
          }}
        >
          <span>01 / LOOK</span>
          <strong>이번 주<br />수업 일정 확인</strong>
          <small>전체 일정 보기 ↗</small>
        </button>
        <button
          type="button"
          className={`start-here__card start-here__choose${previewOpen ? " is-open" : ""}`}
          aria-expanded={previewOpen}
          aria-controls="start-here-class-preview"
          onClick={() => setPreviewOpen((current) => !current)}
        >
          <span>02 / CHOOSE</span>
          <strong>나에게 맞는<br />수련 선택</strong>
          <small>{previewOpen ? "수련 소개 닫기 −" : "수련 소개 열기 +"}</small>
        </button>
        <a
          className="start-here__card start-here__reserve"
          href={reservationUrl}
          target="_blank"
          rel="noreferrer"
          onClick={() => trackInteraction("naver_reservation", "start_here")}
        >
          <span>03 / RESERVE</span>
          <strong>네이버에서<br />수업 예약하기</strong>
          <small>예약으로 이동 ↗</small>
        </a>
      </div>
      <section className="start-here__one-day" aria-labelledby="one-day-practice-title">
        <div className="start-here__one-day-heading">
          <p>ONE-DAY PRACTICE</p>
          <h3 id="one-day-practice-title">광주 여행 중에도<br />하루 수련을 이어가세요.</h3>
        </div>
        <div className="start-here__one-day-detail">
          <p>광주 여행 중 원데이 요가를 찾는 분도 A.P YOGA의 정규 수업에 참여할 수 있습니다. 하타·빈야사·인·이완과 명상 중 일정에 맞는 수련을 네이버에서 확인하세요.</p>
          <dl>
            <div><dt>LOCATION</dt><dd>국립아시아문화전당 인근<br />문화전당역 1·2번 출구에서 도보 약 4분</dd></div>
            <div><dt>BOOKING</dt><dd>네이버에서 일정 확인 후 바로 예약</dd></div>
          </dl>
          <a
            href={reservationUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackInteraction("naver_reservation", "start_here")}
          >
            원데이 요가 일정·예약 보기 <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>
      <div id="start-here-class-preview" className={`start-here__class-preview${previewOpen ? " is-open" : ""}`} hidden={!previewOpen}>
        <div className="start-here__class-intro">
          <p>02 / CHOOSE</p>
          <h3>나에게 맞는 수련을 바로 살펴봐요.</h3>
        </div>
        <div className="start-here__class-list">
          {content.definitions.map((definition) => {
            const expanded = expandedClassId === definition.id;
            const panelId = `start-here-class-${definition.id}`;
            const schedule = getClassDefinitionSchedule(definition, content.week);

            return (
              <article key={definition.id} className={expanded ? "is-open" : undefined}>
                <button
                  type="button"
                  className="start-here__class-trigger"
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => setExpandedClassId((current) => toggleExpandedClass(current, definition.id))}
                >
                  <h3>{definition.name}</h3>
                  <span aria-hidden="true">+</span>
                </button>
                <div id={panelId} className="start-here__class-panel" hidden={!expanded}>
                  <p>{definition.summary}</p>
                  <div className="start-here__class-schedule">
                    <b>WEEKLY SCHEDULE</b>
                    {schedule.length > 0 ? (
                      <dl>
                        {schedule.map((entry) => (
                          <div key={entry.day}>
                            <dt>{entry.day}</dt>
                            <dd>{entry.times.join(" · ")}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p>이번 주 일정은 전체 시간표에서 확인해 주세요.</p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
