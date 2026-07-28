# Landing Schedule Overlay and Gallery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the landing page’s full weekly schedule available in an animated, accessible full-screen overlay and replace landing placeholders with the supplied A.P YOGA photography.

**Architecture:** `App` owns one boolean overlay state and passes its opener to the inline schedule section. A focused `ScheduleOverlay` component consumes the existing `PublicClassContent`, so the public class-data request remains the sole source for both schedule renderings. Image paths live in the existing content module and are consumed by the existing landing components.

**Tech Stack:** React, TypeScript, Vite, CSS, Vitest, Cloudflare Workers static assets.

## Global Constraints

- Preserve the existing A.P YOGA typography, ivory canvas, hairline rules, and editorial composition.
- Do not add a route, database table, API endpoint, or npm dependency.
- Use the admin-backed `PublicClassContent` data for the inline and full-screen weekly schedules.
- The full schedule is a keyboard-accessible modal dialog; close it with its button, Escape, or a backdrop click.
- Respect `prefers-reduced-motion`.
- Use real files from `public/images`; hero imagery loads eagerly and the remaining gallery imagery uses `loading="lazy"`.
- Keep user-authored dirty changes outside the files explicitly modified by a task.

---

## File Structure

- Create: `src/components/ScheduleOverlay.tsx` — full-screen schedule dialog, keyboard handling, focus management, and pure interaction helpers.
- Create: `tests/schedule-overlay.test.ts` — interaction-helper and content-rendering tests.
- Modify: `src/App.tsx` — overlay state, opening trigger focus capture, and component mounting.
- Modify: `src/components/ScrollScheduleOverlay.tsx` — convert the existing schedule action from an anchor to a supplied button callback.
- Modify: `src/content/siteContent.ts` — named immutable paths for the supplied photos.
- Modify: `src/components/HeroSection.tsx` — replace hero placeholder with the specified landscape photo.
- Modify: `src/components/StudioSection.tsx` — replace studio placeholder with the specified wide studio photo.
- Modify: `src/components/ClassAccordion.tsx` — turn the existing image column into a four-image editorial collage.
- Modify: `src/components/RentalSection.tsx` — replace rental placeholder with the selected warm interior photo.
- Modify: `src/styles.css` — dialog reveal, overlay layout, responsive schedule, image collage, and reduced-motion rules.
- Modify: `tests/landing-contract.test.ts` — ensure the schedule trigger and supplied images continue to meet the landing contract.

### Task 1: Add a testable full-schedule dialog

**Files:**
- Create: `src/components/ScheduleOverlay.tsx`
- Create: `tests/schedule-overlay.test.ts`
**Interfaces:**
- Consumes: `PublicClassContent` and `formatScheduleItems` from `src/features/classes/public-class-content.ts`.
- Produces: `ScheduleOverlay`, `shouldCloseScheduleOverlayForKey`, and `isScheduleOverlayBackdropClick` for Task 2.

- [ ] **Step 1: Write the failing dialog-helper tests**

```ts
import { describe, expect, it } from "vitest";
import { isScheduleOverlayBackdropClick, shouldCloseScheduleOverlayForKey } from "../src/components/ScheduleOverlay";

describe("schedule overlay interactions", () => {
  it("closes only when Escape is pressed", () => {
    expect(shouldCloseScheduleOverlayForKey("Escape")).toBe(true);
    expect(shouldCloseScheduleOverlayForKey("Enter")).toBe(false);
  });

  it("closes only when the backdrop itself is clicked", () => {
    const backdrop = {} as EventTarget;
    const child = {} as EventTarget;
    expect(isScheduleOverlayBackdropClick(backdrop, backdrop)).toBe(true);
    expect(isScheduleOverlayBackdropClick(child, backdrop)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/schedule-overlay.test.ts`

Expected: FAIL because `../src/components/ScheduleOverlay` does not exist.

- [ ] **Step 3: Write minimal dialog implementation**

```tsx
export function shouldCloseScheduleOverlayForKey(key: string): boolean {
  return key === "Escape";
}

export function isScheduleOverlayBackdropClick(target: EventTarget, currentTarget: EventTarget): boolean {
  return target === currentTarget;
}

export function ScheduleOverlay({ open, content, onClose }: {
  open: boolean;
  content: PublicClassContent;
  onClose: () => void;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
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
  if (!open) return null;
  return <div className="schedule-dialog-backdrop" onMouseDown={(event) => {
    if (isScheduleOverlayBackdropClick(event.target, event.currentTarget)) onClose();
  }}><section className="schedule-dialog" role="dialog" aria-modal="true" aria-labelledby="full-schedule-title">
    <header><p>01 / WEEKLY SCHEDULE</p><button ref={closeButtonRef} type="button" onClick={onClose}>CLOSE ×</button></header>
    <h2 id="full-schedule-title">This Week</h2>
    <div role="list">{content.week.map((entry) => <article key={entry.day} role="listitem"><h3>{entry.day}</h3><p>{entry.items.length ? formatScheduleItems(entry.items) : "수업 안내 없음"}</p></article>)}</div>
  </section></div>;
}
```

Use imports for `useEffect`, `useRef`, `formatScheduleItems`, and `PublicClassContent`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/schedule-overlay.test.ts`

Expected: PASS with 2 tests.

- [ ] **Step 5: Commit**

```bash
git add src/components/ScheduleOverlay.tsx tests/schedule-overlay.test.ts
git commit -m "2026-07-28 전체 일정 다이얼로그 추가"
```

### Task 2: Connect the existing schedule action to the dialog

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/components/ScrollScheduleOverlay.tsx`
- Modify: `tests/landing-contract.test.ts`
**Interfaces:**
- Consumes: `ScheduleOverlay` from Task 1.
- Produces: an inline `VIEW FULL SCHEDULE` button that opens the same-data dialog.

- [ ] **Step 1: Write the failing schedule trigger contract test**

```ts
import { expect, it } from "vitest";
import { scheduleOverlayActions, scheduleOverlayId } from "../src/components/ScrollScheduleOverlay";

it("keeps the full-schedule opening action on the landing schedule", () => {
  expect(scheduleOverlayId).toBe("schedule");
  expect(scheduleOverlayActions).toEqual(["openFullSchedule"]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: FAIL because `scheduleOverlayActions` is not exported.

- [ ] **Step 3: Wire opening state and restore trigger focus on close**

In `App`, use the exact state and callback shape:

```tsx
const [scheduleOpen, setScheduleOpen] = useState(false);
const scheduleTriggerRef = useRef<HTMLButtonElement>(null);

function openSchedule() { setScheduleOpen(true); }
function closeSchedule() {
  setScheduleOpen(false);
  requestAnimationFrame(() => scheduleTriggerRef.current?.focus());
}
```

Pass `onOpenFullSchedule={openSchedule}` and `triggerRef={scheduleTriggerRef}` to `ScrollScheduleOverlay`. Replace its action anchor with:

```tsx
<button ref={triggerRef} type="button" onClick={onOpenFullSchedule}>
  VIEW FULL SCHEDULE ↗
</button>
```

Mount this after the landing content so it is above every section:

```tsx
<ScheduleOverlay open={scheduleOpen} content={classContent} onClose={closeSchedule} />
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/landing-contract.test.ts tests/schedule-overlay.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx src/components/ScrollScheduleOverlay.tsx tests/landing-contract.test.ts
git commit -m "2026-07-28 랜딩 전체 일정 열기 연결"
```

### Task 3: Replace placeholders with the supplied photo set

**Files:**
- Modify: `src/content/siteContent.ts`
- Modify: `src/components/HeroSection.tsx`
- Modify: `src/components/StudioSection.tsx`
- Modify: `src/components/ClassAccordion.tsx`
- Modify: `src/components/RentalSection.tsx`
- Use existing: `public/images/studio-main.jpg`, `public/images/_IMG0183.jpg`, `public/images/_IMG0259.jpg`, `public/images/_IMG0268.jpg`, `public/images/_IMG0270.jpg`, `public/images/_IMG0276.jpg`, `public/images/_IMG0283.jpg`

**Interfaces:**
- Consumes: immutable `landingImages` from `siteContent.ts`.
- Produces: actual image paths and Korean alt text used by the existing landing sections.

- [ ] **Step 1: Write the failing image-path contract test**

```ts
import { expect, it } from "vitest";
import { landingImages } from "../src/content/siteContent";

it("uses supplied photography instead of the placeholder on the landing page", () => {
  expect(landingImages.hero).toBe("/images/studio-main.jpg");
  expect(landingImages.classes).toHaveLength(4);
  expect(Object.values(landingImages)).not.toContain("/images/ap-yoga-studio-placeholder.png");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: FAIL because `landingImages` is not exported.

- [ ] **Step 3: Add the immutable image map and apply it to landing components**

```ts
export const landingImages = {
  hero: "/images/studio-main.jpg",
  studio: "/images/_IMG0270.jpg",
  classes: [
    "/images/_IMG0268.jpg",
    "/images/_IMG0276.jpg",
    "/images/_IMG0283.jpg",
    "/images/_IMG0259.jpg",
  ],
  rental: "/images/_IMG0183.jpg",
} as const;
```

Use `landingImages.hero` in `HeroSection` without `loading="lazy"`. Use other values with `loading="lazy"`. Replace every placeholder alt with an accurate Korean description. In `ClassAccordion`, map `landingImages.classes` into four figures with `classes-section__image--1` through `--4` so image data remains separate from layout.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/content/siteContent.ts src/components/HeroSection.tsx src/components/StudioSection.tsx src/components/ClassAccordion.tsx src/components/RentalSection.tsx public/images
git commit -m "2026-07-28 랜딩 실사진 갤러리 적용"
```

### Task 4: Style the dialog and four-photo collage

**Files:**
- Modify: `src/styles.css`
- Modify: `tests/landing-contract.test.ts`
**Interfaces:**
- Consumes: `.schedule-dialog-backdrop`, `.schedule-dialog`, and `.classes-section__image--1` through `--4`.
- Produces: responsive and reduced-motion-safe visual presentation.

- [ ] **Step 1: Write the failing CSS contract test**

```ts
import { expect, it } from "vitest";
import { readFileSync } from "node:fs";

it("keeps the schedule dialog animated while respecting reduced motion", () => {
  const css = readFileSync("src/styles.css", "utf8");
  expect(css).toContain(".schedule-dialog-backdrop");
  expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  expect(css).toContain(".schedule-dialog");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: FAIL because the dialog CSS selectors do not exist.

- [ ] **Step 3: Add minimal responsive styling**

```css
.schedule-dialog-backdrop { position: fixed; z-index: 20; inset: 0; overflow-y: auto; background: #faf9f6; animation: schedule-dialog-reveal .38s cubic-bezier(.2,.8,.2,1) both; }
.schedule-dialog { min-height: 100svh; padding: 1.45rem clamp(1.25rem, 3.4vw, 4.5rem); }
.schedule-dialog > header { display: flex; justify-content: space-between; border-bottom: 1px solid #171717; padding-bottom: 1rem; font-family: var(--font-display); font-size: .66rem; }
.schedule-dialog > header button { border: 0; background: transparent; font: inherit; }
.schedule-dialog > div { display: grid; grid-template-columns: repeat(7, 1fr); border-top: 1px solid #171717; }
.schedule-dialog article { min-height: 15rem; padding: 1rem; border-right: 1px solid #171717; }
.classes-section__image--1 { inset: 0 0 auto auto; width: 72%; height: 48%; }
.classes-section__image--2 { top: 42%; left: 0; width: 45%; height: 31%; }
.classes-section__image--3 { right: 0; bottom: 0; width: 61%; height: 34%; }
.classes-section__image--4 { bottom: 0; left: 0; width: 39%; height: 25%; }
@keyframes schedule-dialog-reveal { from { opacity: 0; transform: translateY(3rem); } to { opacity: 1; transform: translateY(0); } }
@media (max-width: 760px) { .schedule-dialog > div { display: block; border-bottom: 1px solid #171717; } .schedule-dialog article { display: grid; min-height: 0; grid-template-columns: 4.5rem 1fr; border-right: 0; border-bottom: 1px solid #171717; } }
@media (prefers-reduced-motion: reduce) { .schedule-dialog-backdrop { animation: none; } }
```

Add the rules next to the existing schedule and class-image CSS, preserving its current color and border tokens.

- [ ] **Step 4: Run focused tests and build**

Run: `npm test -- --run tests/landing-contract.test.ts tests/schedule-overlay.test.ts && npm run build`

Expected: PASS and a successful Vite production build.

- [ ] **Step 5: Commit**

```bash
git add src/styles.css tests/landing-contract.test.ts
git commit -m "2026-07-28 전체 일정과 사진 구성 스타일 적용"
```

### Task 5: Verify in browser and deploy

**Files:**
- No source changes expected.

**Interfaces:**
- Consumes: the completed landing page from Tasks 1–4.
- Produces: an updated Cloudflare Worker deployment.

- [ ] **Step 1: Run complete automated verification**

Run: `npm test -- --run && npm run build && npm run contract:smoke && git diff --check`

Expected: all tests pass, build succeeds, the smoke check reports the Worker contract, and no whitespace errors appear.

- [ ] **Step 2: Manually verify the landing flow**

Run: `npm run dev -- --host 127.0.0.1`

Check desktop and 760px mobile widths: each section uses real photography; `VIEW FULL SCHEDULE` opens the complete admin-backed weekly schedule; the close button, Escape key, and backdrop close it; the trigger regains focus; scrolling returns; reduced-motion mode opens without animated movement.

- [ ] **Step 3: Deploy without replacing configured secrets**

Run: `npm exec -- wrangler deploy --keep-vars`

Expected: `apyoga.co.kr/*` and `www.apyoga.co.kr/*` deployment routes are reported, and existing secrets remain preserved.
