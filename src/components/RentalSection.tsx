import { useEffect, useRef, useState } from "react";
import { landingImages } from "../content/siteContent";
import { groupRentalGuide, usePublicRentalGuide } from "../features/public/rental-guide";
import { cycleRentalPhoto, getRentalSwipeDirection } from "./rental-carousel";
import { copyStudioAddress, studioAddress } from "./studio-address-copy";
import { trackInteraction } from "../features/public/interaction-tracking";

const naverMapUrl = "https://naver.me/5RhfKNtk";

function StudioLocation() {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const copyResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (copyResetTimer.current) clearTimeout(copyResetTimer.current);
  }, []);

  async function handleCopyAddress() {
    if (copyResetTimer.current) clearTimeout(copyResetTimer.current);

    const copied = await copyStudioAddress();
    setCopyStatus(copied ? "copied" : "error");

    if (copied) {
      copyResetTimer.current = setTimeout(() => setCopyStatus("idle"), 1500);
    }
  }

  return (
    <section className="studio-location" aria-labelledby="studio-location-title">
      <div className="studio-location__copy">
        <p className="studio-location__eyebrow">STUDIO LOCATION</p>
        <h2 id="studio-location-title">스튜디오 위치</h2>
        <div className="studio-location__address-row">
          <address>
            <strong>{studioAddress}</strong>
          </address>
          <button
            className={`studio-location__copy-button studio-location__copy-button--${copyStatus}`}
            type="button"
            aria-label="스튜디오 주소 복사"
            onClick={handleCopyAddress}
          >
            {copyStatus === "copied" ? "복사됨" : copyStatus === "error" ? "다시 시도" : (
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                <rect x="4" y="1" width="7" height="7" fill="none" stroke="currentColor" />
                <rect x="1" y="4" width="7" height="7" fill="var(--color-warm-gray)" stroke="currentColor" />
              </svg>
            )}
          </button>
          <span className="sr-only" aria-live="polite">
            {copyStatus === "copied"
              ? "주소가 복사되었습니다."
              : copyStatus === "error"
                ? "주소를 복사하지 못했습니다. 다시 시도해 주세요."
                : ""}
          </span>
        </div>
        <div className="studio-location__access">
          <div>
            <span>PARKING</span>
            <p>양림공영주차장 · 2시간 무료 / 도보 약 8분<br />ACC 지하주차장 B구역 · 유료 / 도보 약 3분<br />남도주차장 · 유료 / 도보 약 2분</p>
          </div>
          <div>
            <span>SUBWAY</span>
            <p>문화전당역 1·2번 출구 · 도보 약 2분</p>
          </div>
        </div>
        <a
          className="text-link"
          href={naverMapUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackInteraction("naver_map", "studio_location")}
        >
          네이버 지도에서 보기 <span aria-hidden="true">↗</span>
        </a>
      </div>

      <div className="studio-location__map" aria-hidden="true">
        <img src="/images/studio-location-map.svg" alt="" loading="lazy" />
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
