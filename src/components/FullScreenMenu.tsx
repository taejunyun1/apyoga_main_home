import { useEffect, useRef } from "react";
import { menuItems } from "../content/siteContent";

type FullScreenMenuProps = {
  open: boolean;
  onClose: () => void;
};

export function FullScreenMenu({ open, onClose }: FullScreenMenuProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const background = document.querySelector<HTMLElement>("[data-menu-background]");
    background?.setAttribute("inert", "");
    background?.setAttribute("aria-hidden", "true");

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      background?.removeAttribute("inert");
      background?.removeAttribute("aria-hidden");
      returnFocusRef.current?.focus();
    };
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div ref={dialogRef} className="full-screen-menu" role="dialog" aria-modal="true" aria-label="Site menu" tabIndex={-1}>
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
