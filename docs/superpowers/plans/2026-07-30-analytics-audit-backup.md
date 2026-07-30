# 클릭 통계·관리자 변경 이력·D1 복구 구현 계획

> **실행 지침:** `superpowers:executing-plans`와 `superpowers:test-driven-development`를 사용해 아래 작업을 순서대로 수행한다.

**목표:** 개인정보를 수집하지 않는 세 가지 클릭 통계, 기존 감사 로그 조회 화면, D1 Time Travel 복구 문서를 현재 Cloudflare MVP에 추가한다.

**구조:** 공개 클릭은 작은 fire-and-forget API로 D1에 저장한다. 관리자 통계와 감사 로그는 기존 세션 인증을 재사용하며, 관리자 핵심 데이터 로딩과 분리된 독립 컴포넌트에서 조회한다. 백업은 별도 저장소 없이 D1 Time Travel과 수동 SQL export 절차만 문서화한다.

**기술:** React, TypeScript, Cloudflare Workers, D1, Vitest, Wrangler 4

---

## Task 1: 클릭 이벤트 저장 모델과 보관 정책

**Files**

- Create: `migrations/0005_interaction_events.sql`
- Create: `src/worker/analytics.ts`
- Modify: `src/worker/cleanup.ts`
- Test: `tests/analytics-events.test.ts`
- Modify test: `tests/cleanup.test.ts`

1. 허용된 이벤트명·출처 조합, 잘못된 입력 거부, 서울 기준 오늘·7일·30일 임계값과 집계를 검증하는 실패 테스트를 작성한다.
2. `npm test -- --run tests/analytics-events.test.ts tests/cleanup.test.ts`를 실행해 새 기능 부재로 실패하는지 확인한다.
3. `interaction_events` 테이블과 인덱스, 입력 파서, 저장·집계 함수를 최소 구현한다.
4. 기존 정리 작업에 180일 이전 클릭 이벤트 삭제를 추가한다.
5. 동일 테스트를 다시 실행해 통과시킨다.

## Task 2: 공개 수집 API와 관리자 조회 API

**Files**

- Create: `src/worker/routes/admin-insights.ts`
- Modify: `src/worker/router.ts`
- Test: `tests/analytics-api.test.ts`
- Test: `tests/admin-insights.test.ts`

1. `POST /api/analytics/events`의 204·400 동작과 관리자 통계·감사 로그의 인증, 페이지네이션, 요약 응답 실패 테스트를 작성한다.
2. `npm test -- --run tests/analytics-api.test.ts tests/admin-insights.test.ts`로 RED를 확인한다.
3. 공개 수집 라우트와 인증된 `/api/admin/analytics`, `/api/admin/audit-logs` 라우트를 구현한다.
4. 감사 로그 상세 JSON은 허용된 핵심 필드만 한국어 요약문으로 변환한다.
5. 대상 테스트를 다시 실행해 통과시킨다.

## Task 3: 랜딩 클릭 추적 연결

**Files**

- Create: `src/features/public/interaction-tracking.ts`
- Modify: `src/components/SiteHeader.tsx`
- Modify: `src/components/StartHereSection.tsx`
- Modify: `src/components/ScrollScheduleOverlay.tsx`
- Modify: `src/components/RentalSection.tsx`
- Test: `tests/interaction-tracking.test.ts`
- Modify test: `tests/landing-contract.test.ts`

1. 추적 요청이 `keepalive`를 사용하고 실패가 원래 클릭 동작을 막지 않는 실패 테스트를 작성한다.
2. 각 클릭 위치가 정확한 이벤트명·출처를 전달하는 계약 테스트를 작성한다.
3. `npm test -- --run tests/interaction-tracking.test.ts tests/landing-contract.test.ts`로 RED를 확인한다.
4. 추적 유틸과 다섯 클릭 위치를 최소 변경으로 연결한다.
5. 대상 테스트를 다시 실행해 통과시킨다.

## Task 4: 관리자 방문 행동과 변경 이력 UI

**Files**

- Create: `src/features/admin/AdminInsights.tsx`
- Modify: `src/features/admin/AdminRentalDashboard.tsx`
- Modify: `src/styles/admin.css`
- Test: `tests/admin-insights-ui.test.ts`
- Modify test: `tests/admin-ui-contract.test.ts`

1. 30일 중심의 세 카드, 오늘·7일 보조 수치, 출처 합계, 변경 이력 50개와 더 보기, 섹션별 오류 재시도를 검증하는 실패 테스트를 작성한다.
2. `npm test -- --run tests/admin-insights-ui.test.ts tests/admin-ui-contract.test.ts`로 RED를 확인한다.
3. 관리자 핵심 reload와 독립된 `AdminInsights` 컴포넌트를 구현하고 대시보드에 배치한다.
4. 현재 관리자 디자인 토큰과 선형 레이아웃을 유지하는 반응형 CSS를 추가한다.
5. 대상 테스트를 다시 실행해 통과시킨다.

## Task 5: D1 복구 문서와 전체 검증·배포

**Files**

- Create: `docs/operations/d1-backup-and-restore.md`
- Test: `tests/d1-backup-docs.test.ts`

1. 설치된 Wrangler의 `d1 export`, `d1 time-travel info`, `d1 time-travel restore` 도움말을 확인한다.
2. 복구 전 export, bookmark·시점 확인, 복구, 검증, 되돌리기 순서를 검증하는 문서 계약 실패 테스트를 작성한다.
3. 실제 CLI 문법과 데이터 덮어쓰기 경고를 포함한 운영 문서를 작성하고 테스트를 통과시킨다.
4. 전체 `npm test -- --run`, `npm run build`, `npx wrangler deploy --dry-run`을 실행한다.
5. 원격 D1 마이그레이션을 적용한 뒤 Worker를 배포하고 운영 API·화면을 점검한다.
6. 검증된 변경을 커밋하고 원격 브랜치에 푸시한다.
