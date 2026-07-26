import { useEffect, useRef } from "react";
import { menuItems } from "../content/siteContent";

type FullScreenMenuProps = {
  open: boolean;
  onClose: () => void;
};

export function FullScreenMenu({ open, onClose }: FullScreenMenuProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div className="full-screen-menu" role="dialog" aria-modal="true" aria-label="Site menu">
      <div className="full-screen-menu__topline">
        <span>A.P YOGA</span>
        <button ref={closeButtonRef} type="button" onClick={onClose} aria-label="메뉴 닫기">
          CLOSE
        </button>
      </div>
      <nav className="full-screen-menu__nav" aria-label="Main navigation">
        {menuItems.map((item, index) => (
          <a
            key={item.label}
            href={item.href}
            target={item.external ? "_blank" : undefined}
            rel={item.external ? "noreferrer" : undefined}
            onClick={onClose}
          >
            <span>{String(index + 1).padStart(2, "0")}</span>
            {item.label}
            <i aria-hidden="true">↗</i>
          </a>
        ))}
      </nav>
      <p className="full-screen-menu__footer">Breathe · Alignment · Flow</p>
    </div>
  );
}
