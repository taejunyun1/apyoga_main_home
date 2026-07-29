# Landing CSS Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 현재 디자인을 픽셀 단위로 유지하면서 랜딩 CSS를 전역·랜딩·운영 화면 파일로 분리한다.

**Architecture:** `src/main.tsx`가 전역, 랜딩, 대관, 관리자 스타일을 순서대로 import한다. 선택자와 선언값은 보존하고, 랜딩의 반복 색상과 선만 동일한 값의 CSS 변수로 치환한다.

**Tech Stack:** React, TypeScript, Vite, PostCSS, Vitest, Playwright CLI

## Global Constraints

- 현재 데스크톱·모바일 디자인과 인터랙션을 변경하지 않는다.
- React 마크업과 클래스 이름을 변경하지 않는다.
- 예약·관리자 선언값은 변경하지 않는다.
- `760px` breakpoint와 reduced-motion 동작을 유지한다.

---

### Task 1: 스타일 파일 경계 계약

**Files:**
- Create: `tests/landing-css-refactor.test.ts`
- Modify: `tests/landing-contract.test.ts`
- Modify: `tests/start-here-section.test.ts`

**Interfaces:**
- Consumes: `src/main.tsx`의 CSS import 순서
- Produces: 세 스타일 파일의 책임을 검증하는 정적 계약

- [x] **Step 1: 파일 경계와 import 순서를 요구하는 테스트를 작성한다**
- [x] **Step 2: `npm test -- --run tests/landing-css-refactor.test.ts`로 새 파일이 없어 실패하는지 확인한다**
- [x] **Step 3: 기존 테스트가 랜딩 CSS를 새 위치에서 읽도록 변경한다**
- [x] **Step 4: 스타일 분리 전까지 새 계약 테스트가 실패하는지 다시 확인한다**

### Task 2: 전역·랜딩·운영 CSS 분리

**Files:**
- Modify: `src/styles.css`
- Create: `src/styles/landing.css`
- Create: `src/styles/rental.css`
- Create: `src/styles/admin.css`
- Modify: `src/main.tsx`

**Interfaces:**
- Consumes: 원본 `src/styles.css`의 선언 순서와 선택자
- Produces: `styles.css → landing.css → rental.css → admin.css` import 순서

- [x] **Step 1: 원본 규칙을 전역·랜딩·운영 그룹으로 기계적으로 분류한다**
- [x] **Step 2: 랜딩 색상과 구분선을 동일 값의 CSS 변수로 치환한다**
- [x] **Step 3: `main.tsx`에서 세 파일을 순서대로 import한다**
- [x] **Step 4: `npm test -- --run tests/landing-css-refactor.test.ts tests/landing-contract.test.ts tests/start-here-section.test.ts`를 실행해 통과를 확인한다**

### Task 3: 대관·관리자 CSS 경계 분리

**Files:**
- Create: `src/styles/rental.css`
- Create: `src/styles/admin.css`
- Delete: `src/styles/operations.css`
- Modify: `src/main.tsx`
- Modify: `tests/landing-css-refactor.test.ts`

**Interfaces:**
- Consumes: `src/styles/operations.css`의 254개 규칙
- Produces: 대관과 관리자 전용 스타일 파일 및 안정적인 cascade 순서

- [x] **Step 1: 대관·관리자 파일 경계를 요구하는 실패 테스트를 작성한다**
- [x] **Step 2: 선택자와 media query를 역할별 파일로 분리한다**
- [x] **Step 3: 이전 파일과 새 두 파일의 254개 선언이 일치하는지 AST로 비교한다**
- [x] **Step 4: 운영 사이트와 관리자 로그인 계산 스타일이 일치하는지 확인한다**

### Task 4: 시각·전체 회귀 검증

**Files:**
- Verify: `src/styles.css`
- Verify: `src/styles/landing.css`
- Verify: `src/styles/rental.css`
- Verify: `src/styles/admin.css`

**Interfaces:**
- Consumes: 로컬 production preview
- Produces: 동일 viewport의 랜딩 스크린샷과 전체 테스트 결과

- [x] **Step 1: `npm test -- --run`으로 전체 Vitest 회귀를 확인한다**
- [x] **Step 2: `npm run build`로 production build를 확인한다**
- [x] **Step 3: 데스크톱과 모바일 랜딩 스크린샷을 캡처해 기준 화면과 비교한다**
- [x] **Step 4: `git diff --check`와 선택자 경계 검사를 실행한다**
