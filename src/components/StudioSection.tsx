import { landingImages } from "../content/siteContent";

export function StudioSection() {
  return (
    <section id="studio" className="split-section studio-section" aria-labelledby="studio-title">
      <div className="split-section__copy">
        <p className="section-index">02 / STUDIO</p>
        <h2 id="studio-title">머물고<br/>다시,<br/>나아가는</h2>
        <p>
몸을 움직이고, 호흡을 느끼며, 일상의 속도를 잠시 내려놓습니다.<br/>
A.P YOGA는 지금의 나로 시작할 수 있는 작은 수련 공간입니다.</p>
        <a className="text-link" href="https://www.instagram.com/apyoga.studio/" target="_blank" rel="noreferrer">
          VISIT INSTAGRAM <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="studio-section__images">
        {landingImages.classes.map((image, index) => (
          <figure className={`studio-section__image studio-section__image--${index + 1}`} key={image}>
            <img src={image} alt={`A.P YOGA 스튜디오의 수련 공간 ${index + 1}`} loading="lazy" />
          </figure>
        ))}
      </div>
    </section>
  );
}
