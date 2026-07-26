import { studioPlaceholder } from "../content/siteContent";

export function RentalSection() {
  return (
    <section id="rental" className="split-section rental-section" aria-labelledby="rental-title">
      <div className="split-section__copy">
        <p className="section-index">04 / SPACE RENTAL</p>
        <h2 id="rental-title">Make room for what matters.</h2>
        <p>
          Our warm, open studio is available for thoughtful gatherings, independent practice, and small creative sessions.
        </p>
        <a className="text-link" href="/reservation/rental">
          RENT THE SPACE <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="split-section__image">
        <img src={studioPlaceholder} alt="임시 A.P YOGA 스튜디오 이미지 — 실제 공간 사진으로 교체 예정" />
      </div>
    </section>
  );
}
