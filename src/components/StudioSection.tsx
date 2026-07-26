import { studioPlaceholder } from "../content/siteContent";

export function StudioSection() {
  return (
    <section id="studio" className="split-section studio-section" aria-labelledby="studio-title">
      <div className="split-section__copy">
        <p className="section-index">02 / STUDIO</p>
        <h2 id="studio-title">A room for your own rhythm.</h2>
        <p>
          A.P YOGA is a light-filled practice room for moving, breathing, and settling into the moment.
          Come as you are; begin where you are.
        </p>
        <a className="text-link" href="https://www.instagram.com/apyoga.studio/" target="_blank" rel="noreferrer">
          VISIT INSTAGRAM <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="split-section__image">
        <img src={studioPlaceholder} alt="임시 A.P YOGA 스튜디오 이미지 — 실제 공간 사진으로 교체 예정" />
      </div>
    </section>
  );
}
