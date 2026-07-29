# Start Here Reservation Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a landing-page conversion section that reuses the existing schedule overlay and class content to guide visitors to Naver reservation.

**Architecture:** `StartHereSection` receives public class content plus callbacks from `App`. The component owns only its expanded class-preview state; `App` owns the schedule dialog and focus-return target so the existing image export implementation remains the single schedule experience.

**Tech Stack:** React, TypeScript, CSS, Vitest, Vite, Cloudflare Workers deployment.

## Global Constraints

- Reuse `ScheduleOverlay`; do not duplicate its schedule or PNG export code.
- Reuse `PublicClassContent.definitions`; do not create a second class-content source.
- Reuse `https://pcmap.place.naver.com/place/1046628757/ticket?entry=bmp` for reservation.
- Preserve existing user changes outside the feature files.

---

### Task 1: Define the Start Here component contract

**Files:**
- Create: `tests/start-here-section.test.ts`
- Create: `src/components/StartHereSection.tsx`

**Interfaces:**
- Consumes: `PublicClassContent`, `onOpenSchedule(): void`, `onScrollToClasses(): void`, `scheduleTriggerRef`.
- Produces: `StartHereSection`, `startHereSectionId`, `startHereActions`, and `naverReservationUrl`.

- [ ] **Step 1: Write the failing test**

```ts
import { expect, it } from "vitest";
import {
  naverReservationUrl,
  startHereActions,
  startHereSectionId,
} from "../src/components/StartHereSection";

it("declares the three-step path to Naver reservation", () => {
  expect(startHereSectionId).toBe("start-here");
  expect(startHereActions).toEqual(["openSchedule", "toggleClassPreview", "scrollToClasses", "openNaverReservation"]);
  expect(naverReservationUrl).toBe("https://pcmap.place.naver.com/place/1046628757/ticket?entry=bmp");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/start-here-section.test.ts`

Expected: FAIL because `StartHereSection` does not exist.

- [ ] **Step 3: Write minimal implementation**

Create the exported constants and a component with three buttons. Render the supplied class definitions only while the second card is expanded. Keep Naver reservation as a normal secure external anchor.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/start-here-section.test.ts`

Expected: PASS.

### Task 2: Wire shared schedule behavior and section navigation

**Files:**
- Modify: `src/App.tsx`
- Modify: `tests/start-here-section.test.ts`

**Interfaces:**
- Consumes: `StartHereSection` from Task 1 and existing `ScheduleOverlay`.
- Produces: callbacks that open the existing dialog and restore focus to the trigger that opened it.

- [ ] **Step 1: Write the failing integration assertion**

```ts
import { readFileSync } from "node:fs";

it("places Start Here between Classes and Rental and reuses the schedule overlay", () => {
  const app = readFileSync("src/App.tsx", "utf8");
  expect(app.indexOf("<ClassAccordion")).toBeLessThan(app.indexOf("<StartHereSection"));
  expect(app.indexOf("<StartHereSection")).toBeLessThan(app.indexOf("<RentalSection"));
  expect(app).toContain("onOpenSchedule");
  expect(app).toContain('document.getElementById("classes")?.scrollIntoView');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/start-here-section.test.ts`

Expected: FAIL because `App` has no Start Here integration.

- [ ] **Step 3: Write minimal implementation**

Import and render `StartHereSection` after `ClassAccordion`. Change `openSchedule` to accept an optional trigger ref and store the concrete button element for close-time focus restoration. Pass the existing hero trigger to `ScrollScheduleOverlay` and the new Start Here trigger to `StartHereSection`. Use `scrollIntoView({ behavior: "smooth", block: "start" })` for Classes.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/start-here-section.test.ts`

Expected: PASS.

### Task 3: Apply responsive visual treatment

**Files:**
- Modify: `src/styles.css`
- Modify: `tests/start-here-section.test.ts`

**Interfaces:**
- Consumes: Start Here class names from Task 1.
- Produces: desktop three-card grid, expandable class preview, and mobile stacked layout.

- [ ] **Step 1: Write the failing style assertion**

```ts
it("styles the Start Here cards and expandable preview without changing the schedule dialog", () => {
  const css = readFileSync("src/styles.css", "utf8");
  expect(css).toContain(".start-here__flow { display: grid; grid-template-columns: repeat(3, 1fr);");
  expect(css).toContain(".start-here__choose.is-open");
  expect(css).toContain(".start-here__reserve");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/start-here-section.test.ts`

Expected: FAIL because Start Here styles do not exist.

- [ ] **Step 3: Write minimal implementation**

Add only Start Here selectors using the existing ivory, sage, yellow gradient, and 1px borders. Add a mobile media-query override and `prefers-reduced-motion` override for the expandable preview.

- [ ] **Step 4: Run tests and build**

Run: `npm test -- tests/start-here-section.test.ts && npm run build`

Expected: PASS and successful Vite build.

### Task 4: Verify and publish

**Files:**
- Verify: `tests/**/*.test.ts`, `src/App.tsx`, `src/components/StartHereSection.tsx`, `src/styles.css`

- [ ] **Step 1: Run complete verification**

Run: `npm test && npm run build`

Expected: all tests pass and the production build completes.

- [ ] **Step 2: Publish the Worker**

Run: `npm exec -- wrangler deploy --keep-vars`

Expected: successful deployment preserving configured secrets.

- [ ] **Step 3: Smoke-check public HTML**

Run: `curl -fsS https://apyoga.co.kr/ | rg "start-here|A.P YOGA"`

Expected: successful response from the deployed site.

## Self-Review

- Spec coverage: Tasks 1–3 cover the three actions, shared data, visual constraints, responsive behavior, and focus return. Task 4 covers deployment.
- Placeholder scan: no TBD/TODO placeholders remain.
- Type consistency: `StartHereSection` consumes `PublicClassContent` and callback names used by `App` exactly as defined in Task 1.
