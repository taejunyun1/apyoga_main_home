import { toBlob } from "html-to-image";
import { useEffect, useRef, useState } from "react";
import {
  formatScheduleItems,
  type PublicClassContent,
} from "../features/classes/public-class-content";
import { getCurrentMonthLabel } from "./ScrollScheduleOverlay";

type ScheduleOverlayProps = {
  open: boolean;
  content: PublicClassContent;
  onClose: () => void;
};

export function shouldCloseScheduleOverlayForKey(key: string): boolean {
  return key === "Escape";
}

export function isScheduleOverlayBackdropClick(target: EventTarget, currentTarget: EventTarget): boolean {
  return target === currentTarget;
}

export function getScheduleExportFileName(now: Date): string {
  const localDate = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((value) => String(value).padStart(2, "0"))
    .join("-");

  return `ap-yoga-weekly-schedule-${localDate}.png`;
}

export function canShareScheduleImage(
  shareNavigator: Pick<Navigator, "share" | "canShare"> | undefined,
  image: File,
): boolean {
  if (!shareNavigator?.share || !shareNavigator.canShare) return false;

  try {
    return shareNavigator.canShare({ files: [image] });
  } catch {
    return false;
  }
}

export function ScheduleOverlay({ open, content, onClose }: ScheduleOverlayProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const scheduleCaptureRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const monthLabel = getCurrentMonthLabel(new Date());

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldCloseScheduleOverlayForKey(event.key)) onClose();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, open]);

  const onSaveImage = async () => {
    const capture = scheduleCaptureRef.current;
    if (!capture || isExporting) return;

    setExportError(null);
    setIsExporting(true);

    try {
      const imageBlob = await toBlob(capture, {
        backgroundColor: "#ffd34e",
        cacheBust: true,
        pixelRatio: 2,
      });
      if (!imageBlob) throw new Error("Could not create the schedule image.");

      const filename = getScheduleExportFileName(new Date());
      const image = new File([imageBlob], filename, { type: "image/png" });
      if (canShareScheduleImage(window.navigator, image)) {
        await window.navigator.share({
          files: [image],
          title: "A.P YOGA 수업 일정",
        });
        return;
      }

      const imageUrl = URL.createObjectURL(imageBlob);
      const link = document.createElement("a");
      link.download = filename;
      link.href = imageUrl;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(imageUrl), 0);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setExportError("이미지 저장에 실패했습니다. 다시 시도해 주세요.");
    } finally {
      setIsExporting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="schedule-dialog-backdrop"
      onMouseDown={(event) => {
        if (isScheduleOverlayBackdropClick(event.target, event.currentTarget)) onClose();
      }}
    >
      <section className="schedule-dialog" role="dialog" aria-modal="true" aria-labelledby="full-schedule-title">
        <header className="schedule-dialog__header">
          <p>01 / WEEKLY SCHEDULE</p>
          <div className="schedule-dialog__header-actions">
            <button
              type="button"
              onClick={onSaveImage}
              disabled={isExporting}
              aria-describedby={exportError ? "schedule-export-error" : undefined}
            >
              {isExporting ? "이미지 생성 중…" : "이미지 저장 ↓"}
            </button>
            <button ref={closeButtonRef} type="button" onClick={onClose}>CLOSE ×</button>
          </div>
        </header>
        <div className="schedule-dialog__capture" ref={scheduleCaptureRef}>
          <div className="schedule-dialog__heading">
            <h2 id="full-schedule-title">{monthLabel}</h2>
            <p>이번 달 수업 안내</p>
          </div>
          <div className="schedule-dialog__grid" role="list" aria-label="이번 달 전체 수업 일정">
            {content.week.map((entry) => (
              <article key={entry.day} role="listitem">
                <h3>{entry.day}</h3>
                <p className="schedule-content">
                  {entry.items.length ? formatScheduleItems(entry.items) : "수업 안내 없음"}
                </p>
              </article>
            ))}
          </div>
        </div>
        {exportError && <p className="schedule-dialog__export-error" id="schedule-export-error" role="status">{exportError}</p>}
      </section>
    </div>
  );
}
