# 대관 캐러셀·모바일 밀도 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 대관 섹션의 사진을 접근 가능한 수동 캐러셀로 바꾸고, 안내를 접힘 패널로 축약하며, 모바일 랜딩의 과도한 여백을 콘텐츠 기준으로 조정한다.

**Architecture:** `RentalSection`은 대관 소개·캐러셀·안내 토글을 조합하는 UI 경계가 된다. 사진 순환과 스와이프 판단은 독립적인 순수 유틸리티로 분리해 테스트하고, CSS는 기존 토큰을 재사용하면서 760px 이하에서 전역 모바일 간격 변수를 통해 적용한다.

**Tech Stack:** React 18, TypeScript, CSS, Vitest, Vite.

## Global Constraints

- 기존 아이보리·세이지·검은 1px 선·Helvetica 기반 타이포는 유지한다.
- 캐러셀은 자동 재생하지 않고, 화살표·키보드·스와이프만 지원한다.
- 안내는 기본 접힘이며 실제 `<button>`과 `aria-expanded`를 사용한다.
- 모바일 변경은 `@media (max-width: 760px)`로 제한하고 데스크톱을 변경하지 않는다.
- 새 의존성을 추가하지 않는다.

---

## File Structure

- Create: `src/components/rental-carousel.ts` — 사진 배열, 인덱스 순환, 스와이프 방향 판정 순수 함수.
- Modify: `src/content/siteContent.ts` — `landingImages.rental`을 다중 사진 배열로 교체.
- Modify: `src/components/RentalSection.tsx` — 캐러셀·안내 토글 UI 및 접근성 이벤트.
- Modify: `src/styles.css` — 전역 모바일 섹션 간격 CSS 변수.
- Modify: `src/styles/landing.css` — 캐러셀, 접힘 패널, 모바일 높이·여백 규칙.
- Create: `tests/rental-carousel.test.ts` — 순환과 스와이프 순수 로직 검증.
- Modify: `tests/landing-contract.test.ts` — 사진 배열, 토글 접근성, 모바일 규칙 계약 검증.

### Task 1: 캐러셀 순수 상태 로직

**Files:**
- Create: `src/components/rental-carousel.ts`
- Create: `tests/rental-carousel.test.ts`

**Interfaces:**
- Produces: `cycleRentalPhoto(currentIndex: number, direction: -1 | 1, count: number): number`
- Produces: `getRentalSwipeDirection(startX: number, endX: number, threshold?: number): -1 | 0 | 1`

- [ ] **Step 1: Write the failing test**

```ts
import { expect, it } from "vitest";
import { cycleRentalPhoto, getRentalSwipeDirection } from "../src/components/rental-carousel";

it("cycles rental photos in both directions", () => {
  expect(cycleRentalPhoto(3, 1, 4)).toBe(0);
  expect(cycleRentalPhoto(0, -1, 4)).toBe(3);
});

it("only treats a deliberate horizontal drag as a swipe", () => {
  expect(getRentalSwipeDirection(200, 140)).toBe(1);
  expect(getRentalSwipeDirection(140, 200)).toBe(-1);
  expect(getRentalSwipeDirection(200, 184)).toBe(0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/rental-carousel.test.ts`

Expected: FAIL because `src/components/rental-carousel.ts` does not exist.

- [ ] **Step 3: Write minimal implementation**

```ts
export function cycleRentalPhoto(currentIndex: number, direction: -1 | 1, count: number): number {
  if (count <= 0) return 0;
  return (currentIndex + direction + count) % count;
}

export function getRentalSwipeDirection(startX: number, endX: number, threshold = 40): -1 | 0 | 1 {
  if (startX - endX >= threshold) return 1;
  if (endX - startX >= threshold) return -1;
  return 0;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/rental-carousel.test.ts`

Expected: PASS, 2 tests.

- [ ] **Step 5: Commit**

```bash
git add src/components/rental-carousel.ts tests/rental-carousel.test.ts
git commit -m "2026-07-30 대관 사진 전환 로직 추가"
```

### Task 2: 다중 대관 사진과 캐러셀 UI

**Files:**
- Modify: `src/content/siteContent.ts`
- Modify: `src/components/RentalSection.tsx`
- Modify: `tests/landing-contract.test.ts`

**Interfaces:**
- Consumes: `cycleRentalPhoto` and `getRentalSwipeDirection` from Task 1.
- Produces: `landingImages.rental` as a readonly 4-item image collection.

- [ ] **Step 1: Write the failing contract test**

```ts
it("uses four supplied images for the rental carousel", () => {
  expect(landingImages.rental).toEqual([
    "/images/_IMG0183.jpg",
    "/images/_IMG0270.jpg",
    "/images/studio-main.jpg",
    "/images/_IMG0255.jpg",
  ]);
});

it("gives rental photo controls accessible labels", () => {
  const rental = readFileSync("src/components/RentalSection.tsx", "utf8");
  expect(rental).toContain('aria-label="이전 공간 사진"');
  expect(rental).toContain('aria-label="다음 공간 사진"');
  expect(rental).toContain('aria-roledescription="carousel"');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: FAIL because `landingImages.rental` is a single string and the carousel controls do not exist.

- [ ] **Step 3: Write minimal implementation**

```tsx
const [photoIndex, setPhotoIndex] = useState(0);
const photo = landingImages.rental[photoIndex];

<div className="rental-carousel" aria-roledescription="carousel" aria-label="A.P YOGA 대관 공간 사진">
  <img src={photo.src} alt={photo.alt} loading="lazy" />
  <button type="button" aria-label="이전 공간 사진" onClick={() => setPhotoIndex((index) => cycleRentalPhoto(index, -1, landingImages.rental.length))}>←</button>
  <button type="button" aria-label="다음 공간 사진" onClick={() => setPhotoIndex((index) => cycleRentalPhoto(index, 1, landingImages.rental.length))}>→</button>
</div>
```

Use `onTouchStart` to store `touches[0].clientX`, then `onTouchEnd` with
`getRentalSwipeDirection` to update the same `photoIndex` state.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/rental-carousel.test.ts tests/landing-contract.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/content/siteContent.ts src/components/RentalSection.tsx tests/landing-contract.test.ts
git commit -m "2026-07-30 대관 공간 사진 캐러셀 적용"
```

### Task 3: 전체 안내 접힘 패널

**Files:**
- Modify: `src/components/RentalSection.tsx`
- Modify: `src/styles/landing.css`
- Modify: `tests/landing-contract.test.ts`

**Interfaces:**
- Consumes: `guideGroups` from `groupRentalGuide`.
- Produces: `rental-guide-toggle` button and `rental-guide-content` panel.

- [ ] **Step 1: Write the failing contract test**

```ts
it("keeps the rental guide collapsed behind an accessible toggle", () => {
  const rental = readFileSync("src/components/RentalSection.tsx", "utf8");
  expect(rental).toContain('aria-controls="rental-guide-content"');
  expect(rental).toContain('aria-expanded={guideOpen}');
  expect(rental).toContain("공간 및 이용 안내");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: FAIL because the guide has no toggle state or accessibility attributes.

- [ ] **Step 3: Write minimal implementation**

```tsx
const [guideOpen, setGuideOpen] = useState(false);

{guideGroups.length > 0 && <section className="rental-guide">
  <button className="rental-guide__toggle" type="button" aria-expanded={guideOpen} aria-controls="rental-guide-content" onClick={() => setGuideOpen((open) => !open)}>
    <span>RENTAL GUIDE</span><strong>공간 및 이용 안내</strong><b aria-hidden="true">{guideOpen ? "−" : "+"}</b>
  </button>
  <div id="rental-guide-content" hidden={!guideOpen}>{/* existing groups */}</div>
</section>}
```

Keep each existing group and entry unchanged inside the panel.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/public-rental-guide.test.ts tests/landing-contract.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/RentalSection.tsx src/styles/landing.css tests/landing-contract.test.ts
git commit -m "2026-07-30 대관 안내 접힘 패널 적용"
```

### Task 4: 모바일 전역 여백·이미지 높이 조정

**Files:**
- Modify: `src/styles.css`
- Modify: `src/styles/landing.css`
- Modify: `tests/landing-contract.test.ts`

**Interfaces:**
- Produces: `--space-section-y-mobile` and `--space-content-gap-mobile` within the mobile media query.

- [ ] **Step 1: Write the failing contract test**

```ts
it("uses global mobile spacing tokens and avoids viewport-height media gaps", () => {
  const global = readFileSync("src/styles.css", "utf8");
  const landing = readFileSync("src/styles/landing.css", "utf8");
  expect(global).toContain("--space-section-y-mobile");
  expect(global).toContain("--space-content-gap-mobile");
  expect(landing).toContain(".split-section__image { min-height: auto;");
  expect(landing).toContain("aspect-ratio: 4 / 5;");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: FAIL because the global mobile variables and ratio-based image rule do not exist.

- [ ] **Step 3: Write minimal implementation**

```css
@media (max-width: 760px) {
  :root {
    --space-section-y-mobile: 2.5rem;
    --space-content-gap-mobile: 2rem;
  }
}
```

```css
@media (max-width: 760px) {
  .split-section__copy, .start-here__copy { padding-block: var(--space-section-y-mobile); }
  .split-section__image, .start-here__image { min-height: auto; aspect-ratio: 4 / 5; }
  .split-section__copy > p:not(.section-index) { margin: var(--space-content-gap-mobile) 0 2.25rem; }
}
```

Set carousel media to the same `aspect-ratio`, then preserve the studio collage's existing ratio because it is not a single image surface.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/styles.css src/styles/landing.css tests/landing-contract.test.ts
git commit -m "2026-07-30 모바일 랜딩 여백 밀도 조정"
```

### Task 5: 통합 검증

**Files:**
- No production file changes expected.

- [ ] **Step 1: Run full automated verification**

Run: `npm test -- --run && npm run build && git diff --check`

Expected: all Vitest files pass, Vite production build succeeds, and `git diff --check` has no output.

- [ ] **Step 2: Run visual browser verification**

Run: `npx vite --host 127.0.0.1`

Use the Playwright CLI at desktop and 390px widths. Verify: four photos cycle from both arrows; keyboard focus reaches both buttons; a swipe changes one photo; guide opens and closes; no large blank image area is visible; desktop remains two-column.

- [ ] **Step 3: Commit verification-only corrections if required**

```bash
git add <changed-files>
git commit -m "2026-07-30 대관 모바일 검증 보정"
```
