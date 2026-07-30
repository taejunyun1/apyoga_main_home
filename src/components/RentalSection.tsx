import { useRef, useState } from "react";
import { landingImages } from "../content/siteContent";
import { groupRentalGuide, usePublicRentalGuide } from "../features/public/rental-guide";
import { cycleRentalPhoto, getRentalSwipeDirection } from "./rental-carousel";

const naverMapUrl = "https://map.naver.com/p/search/%EA%B4%91%EC%A3%BC%EA%B4%91%EC%97%AD%EC%8B%9C%20%EB%8F%99%EA%B5%AC%20%EB%AC%B8%ED%99%94%EC%A0%84%EB%8B%B9%EB%A1%9C%2029";

function StudioLocation() {
  return (
    <section className="studio-location" aria-labelledby="studio-location-title">
      <div className="studio-location__copy">
        <p className="studio-location__eyebrow">STUDIO LOCATION</p>
        <h2 id="studio-location-title">스튜디오 위치</h2>
        <address>
          <strong>광주광역시 동구 문화전당로 29 (남동) 4층</strong>
          <span>국립아시아문화전당 인근</span>
        </address>
        <a className="text-link" href={naverMapUrl} target="_blank" rel="noopener noreferrer">
          네이버 지도에서 보기 <span aria-hidden="true">↗</span>
        </a>
      </div>

      <div className="studio-location__map" aria-hidden="true">
        <svg viewBox="0 0 720 480" preserveAspectRatio="none">
          <g className="studio-location__roads">
            <path d="M-30 112 145 152 278 206 461 184 750 72" />
            <path d="M26 438 192 308 278 206 262 78 278 -25" />
            <path d="M138 -20 142 104 145 152 92 258 88 505" />
            <path d="M360 -20 350 92 374 176 332 302 356 505" />
            <path d="M552 -20 532 102 574 224 520 352 498 505" />
            <path d="M-20 352 118 322 332 302 520 352 754 394" />
            <path d="M424 480 426 362 461 184 650 164 754 196" />
          </g>
          <g className="studio-location__labels">
            <text x="72" y="135">동구청</text>
            <text x="306" y="68">금남로4가역</text>
            <text x="458" y="410">국립아시아문화전당</text>
            <text x="590" y="320">ACC 주차장</text>
          </g>
          <g className="studio-location__pin" transform="translate(420 226)">
            <circle r="39" />
            <text textAnchor="middle" y="4">A.P YOGA</text>
          </g>
        </svg>
      </div>
    </section>
  );
}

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
      <StudioLocation />
    </>
  );
}
