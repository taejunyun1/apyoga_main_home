type SiteHeaderProps = {
  onOpenMenu: () => void;
  onClassNotice: () => void;
};

export function SiteHeader({ onOpenMenu, onClassNotice }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <a className="site-header__brand" href="#top" aria-label="A.P YOGA 홈으로">
        A.P YOGA
      </a>
      <div className="site-header__actions">
        <button className="site-header__class-link" type="button" onClick={onClassNotice}>
          BOOK A CLASS <span aria-hidden="true">↗</span>
        </button>
        <button className="site-header__menu" type="button" onClick={onOpenMenu} aria-haspopup="dialog">
          MENU
        </button>
      </div>
    </header>
  );
}
