type SiteHeaderProps = {
  onOpenMenu: () => void;
};

export function SiteHeader({ onOpenMenu }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <a className="site-header__brand" href="#top" aria-label="A.P YOGA 홈으로">
        A.P YOGA
      </a>
<div className="site-header__actions">
  <a
    className="site-header__class-link"
    href="https://pcmap.place.naver.com/place/1046628757/ticket?entry=bmp"
    target="_blank"
    rel="noreferrer"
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
