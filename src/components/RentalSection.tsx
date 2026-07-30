import { useRef, useState } from "react";
import { landingImages } from "../content/siteContent";
import { groupRentalGuide, usePublicRentalGuide } from "../features/public/rental-guide";
import { cycleRentalPhoto, getRentalSwipeDirection } from "./rental-carousel";

export function RentalSection() {
  const guideGroups = groupRentalGuide(usePublicRentalGuide());
  const [photoIndex, setPhotoIndex] = useState(0);
  const [guideOpen, setGuideOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const photo = landingImages.rental[photoIndex];

  function movePhoto(direction: -1 | 1) {
    setPhotoIndex((index) => cycleRentalPhoto(index, direction, landingImages.rental.length));
  }

  function handleTouchEnd(endX: number) {
    if (touchStartX.current === null) return;
    const direction = getRentalSwipeDirection(touchStartX.current, endX);
    touchStartX.current = null;
    if (direction !== 0) movePhoto(direction);
  }

  return (
    <>
      <section id="rental" className="split-section rental-section" aria-labelledby="rental-title">
        <div className="split-section__copy">
        <p className="section-index">04 / 공간 대관</p>

        <h2 id="rental-title">
          공간이<br/>필요한 순간
        </h2>

        <p>
          A.P YOGA는 요가 수련뿐 아니라 워크숍, 소규모 모임,
          클래스, 촬영 등 다양한 활동을 위한 공간으로도 이용하실 수 있습니다.
          따뜻하고 차분한 공간에서 당신만의 시간을 만들어보세요.
        </p>

        <a className="text-link" href="/reservation/rental">
          대관 예약하기 <span aria-hidden="true">↗</span>
        </a>
        </div>

        <div
          className="split-section__image rental-carousel"
          aria-roledescription="carousel"
          aria-label="A.P YOGA 대관 공간 사진"
          onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
          onTouchEnd={(event) => handleTouchEnd(event.changedTouches[0]?.clientX ?? 0)}
        >
          <img src={photo.src} alt={photo.alt} loading="lazy" />
          <button className="rental-carousel__button rental-carousel__button--previous" type="button" aria-label="이전 공간 사진" onClick={() => movePhoto(-1)}>←</button>
          <button className="rental-carousel__button rental-carousel__button--next" type="button" aria-label="다음 공간 사진" onClick={() => movePhoto(1)}>→</button>
          <div className="rental-carousel__dots" aria-hidden="true">
            {landingImages.rental.map((item, index) => <span className={index === photoIndex ? "is-active" : ""} key={item.src} />)}
          </div>
          <span className="sr-only" aria-live="polite">{photoIndex + 1} / {landingImages.rental.length} {photo.alt}</span>
        </div>
      </section>
      {guideGroups.length > 0 && <section className="rental-guide" aria-label="대관 안내">
        <button className="rental-guide__toggle" type="button" aria-expanded={guideOpen} aria-controls="rental-guide-content" onClick={() => setGuideOpen((open) => !open)}>
          <span>RENTAL GUIDE</span>
          <strong>공간 및 이용 안내</strong>
          <b aria-hidden="true">{guideOpen ? "−" : "+"}</b>
        </button>
        <div id="rental-guide-content" hidden={!guideOpen} className="rental-guide__content">
          {guideGroups.map((group) => <article key={group.title}><p className="section-index">{group.title}</p>{group.entries.map((entry) => <div key={entry.label}><span>{entry.label}</span><p>{entry.value}</p></div>)}</article>)}
        </div>
      </section>}
    </>
  );
}
