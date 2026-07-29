import { landingImages } from "../content/siteContent";

export function HeroSection() {
  return (
    <section id="top" className="hero-section" aria-labelledby="hero-title">
      <div className="hero-section__copy">
        <p className="hero-section__intro">A place to return to your breath.</p>
        <h1 id="hero-title">
          Move.<br/><em>Breathe.</em>
          <br />
          <em>Rest.</em>
        </h1>
        <p className="hero-section__location">GWANGJU · EST. 2020</p>
      </div>
      <div className="hero-section__image">
        <img src={landingImages.hero} alt="창으로 빛이 들어오는 A.P YOGA 수련 공간" />
      </div>
    </section>
  );
}
