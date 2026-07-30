import { trackInteraction } from "../features/public/interaction-tracking";

type SiteHeaderProps = {
  onOpenMenu: () => void;
  reservationUrl: string;
};

export function SiteHeader({ onOpenMenu, reservationUrl }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <a className="site-header__brand" href="#top" aria-label="A.P YOGA 홈으로">
        A.P YOGA
      </a>
<div className="site-header__actions">
  <a
    className="site-header__class-link"
    href={reservationUrl}
    target="_blank"
    rel="noreferrer"
    onClick={() => trackInteraction("naver_reservation", "header")}
  >
    BOOK A CLASS <span aria-hidden="true">↗</span>
  </a>

  <button className="site-header__menu" type="button" onClick={onOpenMenu} aria-haspopup="dialog">
    MENU
  </button>
</div>
    </header>
  );
}
