import { brandSplash } from "../content/siteContent";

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
      <div className="hero-section__image media-fallback" aria-label="A.P YOGA brand mark">
        <img src={brandSplash} alt="A.P YOGA wordmark on a pale yellow field." />
        <span>STUDIO IMAGERY COMING SOON</span>
      </div>
    </section>
  );
}
