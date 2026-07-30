# Studio Location Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 기존 A.P YOGA 랜딩 디자인을 유지하면서 공간 대관 안내 아래에 반응형 스튜디오 위치·지도 블록을 추가한다.

**Architecture:** `RentalSection.tsx`에 작고 독립적인 `StudioLocation` 프레젠테이션 컴포넌트를 추가하고, 기존 랜딩 전용 스타일 파일에 토큰 기반 레이아웃을 정의한다. 외부 지도 SDK 없이 정적 SVG 지도와 네이버 지도 검색 링크를 사용해 성능과 디자인 일관성을 유지한다.

**Tech Stack:** React 19, TypeScript, CSS, Vitest, Vite

## Global Constraints

- 기존 `04 / 공간 대관` 소개, 캐러셀, `RENTAL GUIDE` 동작과 디자인을 변경하지 않는다.
- 위치 블록에 `05` 번호를 추가하지 않는다.
- 기존 전역 색상·간격·선 토큰만 사용한다.
- 모바일에서 위치 텍스트 다음에 지도를 배치하고 불필요한 뷰포트 높이를 사용하지 않는다.
- 외부 지도 SDK와 신규 런타임 의존성을 추가하지 않는다.

---

### Task 1: Studio Location contract

**Files:**
- Modify: `tests/landing-contract.test.ts`
- Modify: `src/components/RentalSection.tsx`

**Interfaces:**
- Consumes: 기존 `RentalSection` 반환 구조
- Produces: `StudioLocation(): JSX.Element`, `.studio-location`, 네이버 지도 링크

- [ ] **Step 1: Write the failing test**

```ts
it("adds the studio location after the rental guide without a new section number", () => {
  const rental = readFileSync("src/components/RentalSection.tsx", "utf8");
  expect(rental).toContain("STUDIO LOCATION");
  expect(rental).toContain("광주광역시 동구 문화전당로 29 (남동) 4층");
  expect(rental).toContain("네이버 지도에서 보기");
  expect(rental).toContain('target="_blank"');
  expect(rental).not.toContain("05 / LOCATION");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/landing-contract.test.ts`

Expected: FAIL because `STUDIO LOCATION` is absent.

- [ ] **Step 3: Write minimal implementation**

Add `StudioLocation` in `src/components/RentalSection.tsx`, render it after `rental-guide`, and include an `aria-hidden` static SVG map with an A.P YOGA pin.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/landing-contract.test.ts`

Expected: PASS.

### Task 2: Token-based responsive styling

**Files:**
- Modify: `tests/landing-contract.test.ts`
- Modify: `src/styles/landing.css`

**Interfaces:**
- Consumes: `.studio-location`, `.studio-location__copy`, `.studio-location__map`, `.studio-location__pin`
- Produces: 50:50 desktop layout and stacked mobile layout

- [ ] **Step 1: Write the failing style contract**

```ts
it("styles the studio location with the existing landing tokens", () => {
  const css = readFileSync("src/styles/landing.css", "utf8");
  expect(css).toContain(".studio-location { display: grid;");
  expect(css).toContain("grid-template-columns: repeat(2, minmax(0, 1fr));");
  expect(css).toContain("background: var(--color-warm-gray);");
  expect(css).toContain(".studio-location__map { border-left: var(--line-ink);");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/landing-contract.test.ts`

Expected: FAIL because `.studio-location` styles are absent.

- [ ] **Step 3: Add the minimal responsive CSS**

Define desktop split layout, map line and pin styles, then add the mobile override inside the existing `@media (max-width: 760px)` block.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/landing-contract.test.ts`

Expected: PASS.

### Task 3: Build and visual verification

**Files:**
- Verify: `src/components/RentalSection.tsx`
- Verify: `src/styles/landing.css`

**Interfaces:**
- Consumes: completed location section
- Produces: production build and desktop/mobile visual evidence

- [ ] **Step 1: Run focused and full tests**

Run: `npm test -- tests/landing-contract.test.ts tests/landing-css-refactor.test.ts`

Expected: all tests PASS.

- [ ] **Step 2: Run the production build**

Run: `npm run build`

Expected: TypeScript and Vite build complete without errors.

- [ ] **Step 3: Inspect in a real browser**

Start Vite, capture desktop and mobile screenshots around `#rental`, and confirm:

- existing rental copy and carousel are unchanged;
- guide remains collapsed;
- location block appears before the footer;
- mobile layout has no oversized blank area or horizontal overflow.
