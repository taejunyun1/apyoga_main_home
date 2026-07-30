# Studio Location Spacing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 위치 섹션의 정보 블록 사이에 균형 잡힌 여백을 추가하고 SVG 지도의 핵심 레이블 겹침을 제거한다.

**Architecture:** 기존 `StudioLocation` 마크업과 2.35:1 지도 컨테이너는 유지한다. CSS의 위치 섹션 간격만 조정하고 독립 SVG 자산의 레이블 좌표 및 배경 플레이트를 수정해 데스크톱과 모바일을 함께 개선한다.

**Tech Stack:** React, TypeScript, CSS, SVG, Vitest, Playwright CLI

## Global Constraints

- 기존 A.P YOGA 랜딩 디자인, 2열 구조, 2.35:1 지도 비율을 유지한다.
- 지도 정보는 `A.P YOGA`, `문화전당역 1·2번 출구`, `국립아시아문화전당`, `도보 약 2분`으로 제한한다.
- 데스크톱과 390px 모바일에서 레이블 충돌 및 잘림이 없어야 한다.

---

### Task 1: 위치 정보 간격 조정

**Files:**
- Modify: `src/styles/landing.css`
- Test: `tests/landing-contract.test.ts`

**Interfaces:**
- Consumes: `.studio-location__copy`, `.studio-location address`, `.studio-location__access`, `.studio-location .text-link`
- Produces: `--studio-location-block-gap` 간격 토큰을 사용하는 위치 섹션

- [ ] **Step 1: 간격 계약 테스트 작성**

```ts
expect(css).toContain("--studio-location-block-gap:");
expect(css).toContain("row-gap: var(--studio-location-block-gap);");
expect(css).toContain(".studio-location__access div + div");
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: FAIL because the spacing token and adjacent block rule are absent.

- [ ] **Step 3: 최소 CSS 구현**

```css
.studio-location__copy {
  --studio-location-block-gap: clamp(1rem, 1.5vw, 1.5rem);
  row-gap: var(--studio-location-block-gap);
}
.studio-location h2,
.studio-location address,
.studio-location__access { margin: 0; }
.studio-location__access div + div { margin-top: 0; }
```

모바일에서는 `.studio-location__access div + div { margin-top: .5rem; }`을 적용한다.

- [ ] **Step 4: 계약 테스트 통과 확인**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: PASS.

### Task 2: SVG 레이블 충돌 제거

**Files:**
- Modify: `public/images/studio-location-map.svg`
- Test: `tests/landing-contract.test.ts`

**Interfaces:**
- Consumes: `/images/studio-location-map.svg`
- Produces: `id="station-label"`, `id="studio-label"`, `id="acc-label"`이 분리된 SVG

- [ ] **Step 1: SVG 레이블 계약 테스트 작성**

```ts
expect(map).toContain('id="station-label"');
expect(map).toContain('id="studio-label"');
expect(map).toContain('id="acc-label"');
expect(map).toContain('class="map-label-plate"');
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: FAIL because named label groups and label plates are absent.

- [ ] **Step 3: SVG 레이블 재배치**

문화전당역은 우상단, A.P YOGA는 좌하단, 문화전당은 우하단에 고정하고 각 텍스트 뒤에 `fill="#ecece9"` 배경 플레이트를 둔다. `walking-route`는 세 레이블의 바운딩 박스를 통과하지 않는 곡선으로 수정한다.

- [ ] **Step 4: 계약 테스트 통과 확인**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: PASS.

### Task 3: 시각 및 전체 회귀 검증

**Files:**
- Verify: `src/styles/landing.css`
- Verify: `public/images/studio-location-map.svg`

- [ ] **Step 1: 전체 자동 검증**

Run: `npm test -- --run && npm run build && git diff --check`

Expected: 36 test files pass, build exits 0, and `git diff --check` prints no errors.

- [ ] **Step 2: 데스크톱 시각 검증**

Playwright에서 `1200×900`으로 `http://127.0.0.1:5174/#rental`을 열고 `.studio-location`을 화면 상단으로 스크롤한다. 정보 블록 간격과 SVG 레이블 충돌이 없는지 확인한다.

- [ ] **Step 3: 모바일 시각 검증**

같은 페이지를 `390×844`로 변경해 PARKING/SUBWAY 간격, 지도 글자 잘림, 레이블 충돌이 없는지 확인한다.

- [ ] **Step 4: 변경 커밋**

```bash
git add src/styles/landing.css public/images/studio-location-map.svg tests/landing-contract.test.ts
git commit -m "2026-07-30 위치 섹션 여백과 SVG 지도 개선"
```
