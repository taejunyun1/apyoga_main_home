import { landingImages } from "../content/siteContent";
import { groupRentalGuide, usePublicRentalGuide } from "../features/public/rental-guide";

export function RentalSection() {
  const guideGroups = groupRentalGuide(usePublicRentalGuide());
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

        <div className="split-section__image"><img src={landingImages.rental} alt="따뜻한 테이블이 놓인 A.P YOGA 공간" loading="lazy" /></div>
      </section>
      {guideGroups.length > 0 && <section className="rental-guide" aria-label="대관 안내">
        {guideGroups.map((group) => <article key={group.title}><p className="section-index">{group.title}</p>{group.entries.map((entry) => <div key={entry.label}><span>{entry.label}</span><p>{entry.value}</p></div>)}</article>)}
      </section>}
    </>
  );
}
