import { studioPlaceholder } from "../content/siteContent";

export function HeroSection() {
  return (
    <section id="top" className="hero-section" aria-labelledby="hero-title">
      <div className="hero-section__copy">
        <p className="hero-section__intro">A place to return to your breath.</p>
        <h1 id="hero-title">
          Practice <em>slowly.</em>
          <br />
          Live <em>fully.</em>
        </h1>
        <p className="hero-section__location">SEOUL · EST. 2016</p>
      </div>
      <div className="hero-section__image">
        <img src={studioPlaceholder} alt="임시 A.P YOGA 스튜디오 이미지 — 실제 공간 사진으로 교체 예정" />
      </div>
    </section>
  );
}
