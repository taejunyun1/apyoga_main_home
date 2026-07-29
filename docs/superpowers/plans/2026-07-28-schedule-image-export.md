# Weekly Schedule Image Export Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a visitor download the open A.P YOGA weekly schedule as a PNG image.

**Architecture:** Keep image-export state and the capture ref inside `ScheduleOverlay`. Render the schedule-only heading and seven-day grid inside the capture target, use `html-to-image` to produce a high-density PNG, and trigger a browser download through a temporary anchor.

**Tech Stack:** React 19, TypeScript, Vitest, `html-to-image`, Vite.

## Global Constraints

- The exported node excludes dialog controls and the page backdrop.
- The output uses the existing schedule gradient and is named `ap-yoga-weekly-schedule-YYYY-MM-DD.png`.
- Export is browser-only; do not change Worker, D1, admin, or public API code.
- The button must communicate busy and failure states in Korean.

---

### Task 1: Define the stable export filename

**Files:**
- Modify: `tests/schedule-overlay.test.ts`
- Modify: `src/components/ScheduleOverlay.tsx`

**Interfaces:**
- Produces: `getScheduleExportFileName(now: Date): string`
- Consumes: `Date` supplied by the click handler.

- [ ] **Step 1: Write the failing test**

```ts
import { getScheduleExportFileName } from "../src/components/ScheduleOverlay";

it("creates a dated PNG filename for a weekly schedule", () => {
  expect(getScheduleExportFileName(new Date(2026, 6, 28, 0, 5)))
    .toBe("ap-yoga-weekly-schedule-2026-07-28.png");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/schedule-overlay.test.ts`

Expected: FAIL because `getScheduleExportFileName` is not exported.

- [ ] **Step 3: Write the minimal implementation**

```ts
export function getScheduleExportFileName(now: Date): string {
  const localDate = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((value) => String(value).padStart(2, "0"))
    .join("-");
  return `ap-yoga-weekly-schedule-${localDate}.png`;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/schedule-overlay.test.ts`

Expected: PASS.

### Task 2: Add capture and download UI

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `src/components/ScheduleOverlay.tsx`
- Modify: `src/styles.css`
- Modify: `tests/landing-contract.test.ts`

**Interfaces:**
- Consumes: `getScheduleExportFileName(now)` from Task 1.
- Produces: A header `이미지 저장 ↓` action that downloads the content ref as PNG.

- [ ] **Step 1: Write the failing UI contract**

```ts
expect(readFile("src/components/ScheduleOverlay.tsx")).toContain("이미지 저장");
expect(readFile("src/components/ScheduleOverlay.tsx")).toContain("toPng");
expect(readFile("src/styles.css")).toContain("schedule-dialog__export-error");
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: FAIL because export UI and export-specific status style do not exist.

- [ ] **Step 3: Install the browser capture dependency**

Run: `npm install html-to-image`

Expected: `package.json` and `package-lock.json` list the dependency.

- [ ] **Step 4: Implement the minimal export behavior**

```ts
const scheduleCaptureRef = useRef<HTMLDivElement>(null);
const [isExporting, setIsExporting] = useState(false);

const onSaveImage = async () => {
  if (!scheduleCaptureRef.current || isExporting) return;
  setIsExporting(true);
  try {
    const dataUrl = await toPng(scheduleCaptureRef.current, {
      backgroundColor: "#ffd34e",
      cacheBust: true,
      pixelRatio: 2,
    });
    const link = document.createElement("a");
    link.download = getScheduleExportFileName(new Date());
    link.href = dataUrl;
    link.click();
  } finally {
    setIsExporting(false);
  }
};
```

Place the weekly heading and grid inside `<div ref={scheduleCaptureRef}>`, render the button beside `CLOSE ×`, and add an error message when image generation rejects.

- [ ] **Step 5: Run focused tests and production build**

Run: `npm test -- --run tests/schedule-overlay.test.ts tests/landing-contract.test.ts && npm run build`

Expected: tests and TypeScript/Vite build pass.

### Task 3: Verify the completed behavior

**Files:**
- Verify: `src/components/ScheduleOverlay.tsx`
- Verify: `src/styles.css`

- [ ] **Step 1: Run the full test suite**

Run: `npm test -- --run`

Expected: all test files pass.

- [ ] **Step 2: Inspect the production diff**

Run: `git diff --check`

Expected: no whitespace errors.

- [ ] **Step 3: Run a browser check**

Run: `npm run dev -- --host 127.0.0.1`

Expected: open the schedule, click `이미지 저장 ↓`, and confirm the browser saves a readable PNG without overlay controls.
