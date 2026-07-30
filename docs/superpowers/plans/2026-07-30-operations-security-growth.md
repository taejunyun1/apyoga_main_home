# Operations Security and Growth Measurement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 관리자 로그인 남용과 공통 브라우저 공격면을 줄이고, 운영 스모크 테스트와 2~4주 홍보 측정 절차를 재현 가능하게 만든다.

**Architecture:** 로그인 실패 상태는 기존 D1에 해시 식별자로 저장하고 인증 라우터 앞에서 검사한다. 보안 헤더는 Worker 최종 응답 래퍼 한 곳에서 적용하며, 분석 데이터 구조와 랜딩 UI는 변경하지 않는다. 운영 검증은 자동 비파괴 검사와 한 건의 통제된 실제 신청 점검으로 분리한다.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Cloudflare Workers, D1, Wrangler, Turnstile, Resend

## Global Constraints

- 공개 랜딩의 레이아웃, 문구, 이미지, 인터랙션은 변경하지 않는다.
- 현재 관리자 ID와 비밀번호 Secret은 변경하지 않는다.
- 관리자 세션은 8시간 유지한다.
- 로그인 제한은 15분 창에서 5회 실패 후 15분 차단한다.
- 원본 IP를 D1에 저장하지 않는다.
- 네이버 예약 클릭은 예약 완료가 아니라 외부 예약 페이지 이동 관심도로 표현한다.
- high 및 critical `npm audit` 취약점은 0건이어야 한다.

---

### Task 1: 로그인 실패 제한 데이터와 순수 로직

**Files:**
- Create: `migrations/0006_admin_login_attempts.sql`
- Create: `src/worker/admin-login-rate-limit.ts`
- Create: `tests/admin-login-rate-limit.test.ts`

**Interfaces:**
- Produces: `loginIdentifierHash(ip: string, username: string): Promise<string>`
- Produces: `getLoginLimit(db, hash, now): Promise<{ limited: boolean; retryAfterSeconds: number }>`
- Produces: `recordLoginFailure(db, hash, now): Promise<{ limited: boolean; retryAfterSeconds: number }>`
- Produces: `clearLoginFailures(db, hash): Promise<void>`

- [ ] **Step 1: Write failing rate-limit tests**

테스트 D1 fixture로 새 식별자는 허용되고, 5번째 실패 후 900초 제한되며, 15분 뒤 새 창으로 초기화되고, 성공 정리는 행을 삭제하는지 검증한다.

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test -- --run tests/admin-login-rate-limit.test.ts`

Expected: FAIL because `admin-login-rate-limit.ts` does not exist.

- [ ] **Step 3: Add migration**

```sql
CREATE TABLE admin_login_attempts (
  identifier_hash TEXT PRIMARY KEY,
  failed_count INTEGER NOT NULL DEFAULT 0,
  window_started_at TEXT NOT NULL,
  blocked_until TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_admin_login_attempts_updated_at
ON admin_login_attempts (updated_at);
```

- [ ] **Step 4: Implement minimal D1 logic**

Use `crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${ip}\n${username.trim().toLowerCase()}`))`, a 15-minute window, five failures, and a 15-minute block. Never return or persist the input IP.

- [ ] **Step 5: Run tests to verify GREEN**

Run: `npm test -- --run tests/admin-login-rate-limit.test.ts`

Expected: all new tests pass.

- [ ] **Step 6: Commit**

```bash
git add migrations/0006_admin_login_attempts.sql src/worker/admin-login-rate-limit.ts tests/admin-login-rate-limit.test.ts
git commit -m "2026-07-30 관리자 로그인 실패 제한 추가"
```

### Task 2: 인증 라우트와 로그인 UI 연결

**Files:**
- Modify: `src/worker/router.ts`
- Modify: `src/features/admin/AdminLoginPage.tsx`
- Modify: `tests/admin-auth.test.ts`
- Modify: `tests/admin-space.test.ts`

**Interfaces:**
- Consumes: Task 1 rate-limit functions.
- Produces: `POST /api/admin/login` responses with `429`, `Retry-After`, and `{ error, retryAfterSeconds }`.

- [ ] **Step 1: Write failing route tests**

로그인 전에 현재 제한을 확인하고, 실패를 기록하며, 제한 중 `verifyAdminCredentials` 결과와 관계없이 429를 반환하고, 성공 시 실패 기록을 지우는 계약을 작성한다.

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test -- --run tests/admin-auth.test.ts tests/admin-space.test.ts`

Expected: new 429 and reset assertions fail.

- [ ] **Step 3: Implement route integration**

`CF-Connecting-IP ?? "unknown"`과 제출 ID로 해시를 만들고 다음 순서를 지킨다.

1. existing limit check
2. credential verification
3. failure recording or success clearing
4. session creation

429 응답에는 `Retry-After` 초 값을 정수 문자열로 제공한다.

- [ ] **Step 4: Show a stable Korean UI message**

`AdminLoginPage`는 429 JSON의 `retryAfterSeconds`를 읽어 “로그인 시도가 많습니다. 잠시 후 다시 시도해 주세요.”를 표시한다. 사용자 ID 존재 여부는 노출하지 않는다.

- [ ] **Step 5: Run tests to verify GREEN**

Run: `npm test -- --run tests/admin-auth.test.ts tests/admin-space.test.ts tests/admin-ui-contract.test.ts`

Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/worker/router.ts src/features/admin/AdminLoginPage.tsx tests/admin-auth.test.ts tests/admin-space.test.ts tests/admin-ui-contract.test.ts
git commit -m "2026-07-30 관리자 로그인 제한 응답 연결"
```

### Task 3: 만료 레코드 정리

**Files:**
- Modify: `src/worker/cleanup.ts`
- Modify: `tests/cleanup.test.ts`

**Interfaces:**
- Consumes: `admin_sessions` and `admin_login_attempts`.
- Produces: daily deletion of expired sessions and login-attempt rows older than 24 hours.

- [ ] **Step 1: Write failing cleanup assertions**

정리 쿼리 첫 부분에서 `expires_at <= now` 세션과 `updated_at < now - 24 hours` 로그인 기록을 삭제하는지 검증한다.

- [ ] **Step 2: Run RED**

Run: `npm test -- --run tests/cleanup.test.ts`

- [ ] **Step 3: Add cleanup queries**

Use bound ISO time values and SQLite `datetime(?, '-24 hours')`.

- [ ] **Step 4: Run GREEN**

Run: `npm test -- --run tests/cleanup.test.ts`

- [ ] **Step 5: Commit**

```bash
git add src/worker/cleanup.ts tests/cleanup.test.ts
git commit -m "2026-07-30 만료 인증 기록 정리 강화"
```

### Task 4: 공통 보안 헤더

**Files:**
- Modify: `src/worker/index.ts`
- Create: `tests/security-headers.test.ts`
- Modify: `tests/seo-robots-header.test.ts`

**Interfaces:**
- Produces: `withResponseHeaders(request, response): Response`.

- [ ] **Step 1: Write failing header tests**

공개 HTML과 API 모두에 `nosniff`, `DENY`, referrer policy, permissions policy, 제한 CSP가 있고 관리자·예약·API에는 검색 제외 헤더도 유지되는지 검증한다.

- [ ] **Step 2: Run RED**

Run: `npm test -- --run tests/security-headers.test.ts tests/seo-robots-header.test.ts`

- [ ] **Step 3: Implement one final response wrapper**

Set:

```text
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'
```

Preserve all original response fields and `X-Robots-Tag`.

- [ ] **Step 4: Run GREEN**

Run: `npm test -- --run tests/security-headers.test.ts tests/seo-robots-header.test.ts`

- [ ] **Step 5: Commit**

```bash
git add src/worker/index.ts tests/security-headers.test.ts tests/seo-robots-header.test.ts
git commit -m "2026-07-30 Worker 공통 보안 헤더 적용"
```

### Task 5: 개발 도구 취약점 해소

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`

**Interfaces:**
- Produces: a dependency tree with zero high/critical advisories.

- [ ] **Step 1: Capture current audit**

Run: `npm audit --json`

Expected: 1 critical, 6 high, 3 moderate vulnerabilities.

- [ ] **Step 2: Upgrade direct development tools**

Run:

```bash
npm install --save-dev vite@latest vitest@latest wrangler@latest @vitejs/plugin-react@latest
```

- [ ] **Step 3: Verify audit**

Run: `npm audit --audit-level=high`

Expected: exit 0 with zero high or critical vulnerabilities.

- [ ] **Step 4: Verify tests and build compatibility**

Run:

```bash
npm test -- --run
npm run build
npx wrangler deploy --dry-run
```

Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json
git commit -m "2026-07-30 개발 도구 보안 업데이트"
```

### Task 6: 운영 측정과 스모크 절차

**Files:**
- Create: `docs/operations/production-smoke-test.md`
- Create: `docs/operations/marketing-measurement.md`
- Create: `tests/operations-docs.test.ts`

**Interfaces:**
- Produces: repeatable non-destructive and controlled destructive checks.

- [ ] **Step 1: Write failing documentation contract**

문서에 운영 URL, 다섯 관리자 메뉴, Turnstile, 이메일 전달 상태, 테스트 신청 취소, 세 보안 헤더, 2주/4주 측정일, 세 이벤트 이름, Search Console 지표, “예약 완료율 아님” 문구가 있는지 테스트한다.

- [ ] **Step 2: Run RED**

Run: `npm test -- --run tests/operations-docs.test.ts`

- [ ] **Step 3: Write production smoke runbook**

비파괴 curl 검사와 브라우저 확인 순서, 한 건의 통제된 신청 생성·메일 전달 상태·취소 절차를 분리해 작성한다.

- [ ] **Step 4: Write marketing measurement runbook**

동일 요일 기준으로 오늘/7일/30일 값을 기록하는 표와 다음 계산을 포함한다.

```text
예약 이동 관심도 = naver_reservation / full_schedule
헤더 비중 = header naver_reservation / all naver_reservation
수련 선택 비중 = start_here naver_reservation / all naver_reservation
```

네이버 예약 실제 완료 수는 네이버 예약 통계에서 별도로 기록한다.

- [ ] **Step 5: Run GREEN**

Run: `npm test -- --run tests/operations-docs.test.ts`

- [ ] **Step 6: Commit**

```bash
git add docs/operations/production-smoke-test.md docs/operations/marketing-measurement.md tests/operations-docs.test.ts
git commit -m "2026-07-30 운영 점검과 홍보 측정 절차 문서화"
```

### Task 7: 전체 검증, 배포, 운영 점검, 병합과 push

**Files:**
- No planned source changes.

**Interfaces:**
- Consumes: all previous tasks.
- Produces: deployed Worker and pushed `main`.

- [ ] **Step 1: Apply D1 migration**

Run:

```bash
npx wrangler d1 migrations apply ap-yoga-space --remote
```

Expected: migration `0006_admin_login_attempts.sql` applied.

- [ ] **Step 2: Full local verification**

Run:

```bash
npm test -- --run
npm run build
npm audit --audit-level=high
npx wrangler deploy --dry-run
git diff --check
```

- [ ] **Step 3: Deploy**

Run: `npx wrangler deploy`

Record the returned Worker version ID.

- [ ] **Step 4: Run production non-destructive smoke**

Check status, JSON, security headers, robots headers, Turnstile configuration, admin session endpoint, and menu bundle using `docs/operations/production-smoke-test.md`.

- [ ] **Step 5: Run controlled browser smoke**

Log in, visit all five admin menus, confirm Turnstile first-load behavior, create one clearly marked test request, verify admin list and delivery status, and cancel it.

- [ ] **Step 6: Check public search visibility**

Query Google and Naver for the canonical domain and branded/local terms. Record what can be observed now; Search Console metrics that require accumulated data remain scheduled for the 2-week and 4-week checkpoints.

- [ ] **Step 7: Merge to main and push**

After all checks pass:

```bash
git checkout main
git merge --ff-only codex/ops-security-growth
git push origin main
```

Expected: remote `main` contains the original six admin-menu commits and all security/operations commits.

