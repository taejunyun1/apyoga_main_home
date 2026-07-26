export function RentalSection() {
  return (
    <section id="rental" className="split-section rental-section" aria-labelledby="rental-title">
      <div className="split-section__copy">
        <p className="section-index">04 / SPACE RENTAL</p>
        <h2 id="rental-title">Make room for what matters.</h2>
        <p>
          Our warm, open studio is available for thoughtful gatherings, independent practice, and small creative sessions.
        </p>
        <a className="text-link" href="mailto:apyoga.app@gmail.com?subject=Space%20rental%20enquiry">
          ENQUIRE ABOUT THE SPACE <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="split-section__image media-fallback" role="img" aria-label="Space rental image placeholder">
        <span>SPACE</span>
      </div>
    </section>
  );
}
