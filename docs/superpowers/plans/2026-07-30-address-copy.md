# Address Copy Button Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 위치 섹션 주소 옆에 작고 접근 가능한 주소 복사 버튼을 추가한다.

**Architecture:** 주소 문자열과 복사 함수는 독립 모듈에 두고 `StudioLocation`은 복사 상태만 관리한다. Clipboard API를 우선 사용하고 지원되지 않으면 DOM 기반 복사로 대체한다.

**Tech Stack:** React, TypeScript, CSS, Vitest, Playwright CLI, Cloudflare Workers

## Global Constraints

- 복사 주소는 `광주광역시 동구 문화전당로 29 (남동) 4층`이다.
- 버튼은 주소 글자 높이 정도의 작은 무테 아이콘 형태다.
- 성공 상태는 1.5초 동안 `복사됨`, 실패 상태는 `다시 시도`로 표시한다.
- 기존 위치 섹션 높이와 2열 구조를 유지한다.

---

### Task 1: 주소 복사 유틸리티와 UI

**Files:**
- Create: `src/components/studio-address-copy.ts`
- Modify: `src/components/RentalSection.tsx`
- Modify: `src/styles/landing.css`
- Test: `tests/landing-contract.test.ts`
- Test: `tests/studio-address-copy.test.ts`

**Interfaces:**
- Produces: `studioAddress: string`
- Produces: `copyStudioAddress(clipboard?: Pick<Clipboard, "writeText">): Promise<boolean>`

- [x] **Step 1: 실패하는 유틸리티 및 UI 계약 테스트 작성**

```ts
expect(studioAddress).toBe("광주광역시 동구 문화전당로 29 (남동) 4층");
expect(await copyStudioAddress({ writeText })).toBe(true);
expect(rental).toContain('aria-label="스튜디오 주소 복사"');
expect(css).toContain(".studio-location__copy-button");
```

- [x] **Step 2: 테스트 실패 확인**

Run: `npm test -- --run tests/studio-address-copy.test.ts tests/landing-contract.test.ts`

Expected: FAIL because the module and UI do not exist.

- [x] **Step 3: 최소 구현**

주소 상수와 Clipboard API 기반 복사 함수를 만들고, `RentalSection.tsx`에서 `idle | copied | error` 상태를 관리한다. 버튼 클릭 후 성공 상태는 1500ms 뒤 초기화한다.

- [x] **Step 4: 테스트 통과 확인**

Run: `npm test -- --run tests/studio-address-copy.test.ts tests/landing-contract.test.ts`

Expected: PASS.

### Task 2: 시각 검증 및 배포

**Files:**
- Verify: `src/components/RentalSection.tsx`
- Verify: `src/styles/landing.css`

- [x] **Step 1: 전체 검증**

Run: `npm test -- --run && npm run build && git diff --check`

Expected: all tests pass, build exits 0, and no whitespace errors are reported.

- [x] **Step 2: 데스크톱·모바일 확인**

`1200×900`과 `390×844`에서 주소 줄과 복사 버튼이 겹치거나 섹션 높이를 불필요하게 늘리지 않는지 확인한다.

- [x] **Step 3: 커밋**

```bash
git add docs/superpowers/plans/2026-07-30-address-copy.md src/components/studio-address-copy.ts src/components/RentalSection.tsx src/styles/landing.css tests/studio-address-copy.test.ts tests/landing-contract.test.ts
git commit -m "2026-07-30 스튜디오 주소 복사 버튼 추가"
```

- [x] **Step 4: Cloudflare 배포**

Run: `npx wrangler deploy --keep-vars`

Expected: `apyoga.co.kr/*` route and a new Worker version ID are reported.
