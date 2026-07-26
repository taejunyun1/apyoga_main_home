# 대체됨: A.P YOGA 공간 대관 예약 서비스 Implementation Plan

> 이 계획은 대관 전용 구조를 전제로 작성됐다. 통합 운영 플랫폼과 1단계 랜딩·공간 대관 MVP를 위한 새 계획이 이를 대체한다.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 기존 회원 앱과 분리된 Cloudflare 기반 공간 대관 홈페이지, 예약 신청, 이메일 알림과 관리자 운영 화면을 만든다.

**Architecture:** `ap-yoga-space` Worker가 Vite로 빌드한 React 정적 자산을 제공하고 `/api/*`는 Worker 코드가 처리한다. 신규 D1에 예약·시간대·차단 일정·세션·이메일 전달 기록을 저장하며, `pending`과 `approved` 상태에는 partial unique index로 중복 예약을 막는다. 기존 `APyoga_app` 리소스에는 의존하거나 쓰지 않는다.

**Tech Stack:** React 19, TypeScript 5, Vite, Tailwind CSS 3, Vitest, Cloudflare Workers, D1, Turnstile, Resend API, Wrangler 4.

## Global Constraints

- 새 서비스는 `/Users/taejun-yun/Documents/Codex/apyoga_space`에서만 구현한다.
- 기존 `APyoga_app`, `ap-yoga-reservation-crm` Pages, 기존 D1, `api.apyoga.co.kr`, 기존 Secret을 변경·삭제·초기화하지 않는다.
- 신규 Worker 이름은 `ap-yoga-space`, 신규 D1 이름은 `ap-yoga-space`, D1 binding은 `DB`다.
- 코드·Git·문서·클라이언트 번들에 `RESEND_API_KEY`, 관리자 비밀번호, 세션 키, Turnstile 비밀 키를 저장하지 않는다.
- 관리자 알림 수신자는 `apyoga.app@gmail.com`; 기본 발신자는 Resend 인증이 끝난 `A.P YOGA <no-reply@apyoga.co.kr>`다.
- 회원가입·결제·기존 수련 예약·회원 CRM은 구현하지 않는다.
- 개인정보는 1년 보관하며 cron Worker가 매일 오래된 `bookings`와 연결된 `email_deliveries`를 삭제한다.

---

## File Structure

- `migrations/0001_initial.sql`: 예약 전용 D1 테이블, partial unique index, 기본 시간대.
- `src/worker/index.ts`: fetch와 scheduled 이벤트 진입점, 정적 자산 fallback.
- `src/worker/router.ts`: method/path dispatch와 JSON 응답 조립.
- `src/worker/env.ts`: Worker binding 타입.
- `src/worker/http.ts`: JSON, 오류, 쿠키와 보안 헤더 helpers.
- `src/worker/validation.ts`: 공개 신청과 관리자 입력의 런타임 검증.
- `src/worker/availability.ts`: 날짜·시간대의 예약 가능 상태 계산.
- `src/worker/bookings.ts`: 예약 생성과 상태 변경 D1 쿼리.
- `src/worker/admin-auth.ts`: password hash 비교와 session 관리.
- `src/worker/email.ts`: Resend 호출과 전달 기록.
- `src/worker/cleanup.ts`: 1년 초과 개인정보 삭제.
- `src/worker/routes/*.ts`: public/admin API의 얇은 route handlers.
- `src/types.ts`: UI와 API가 공유하는 도메인 타입.
- `src/lib/api.ts`: 브라우저 fetch client.
- `src/features/public/*`: 소개, 캘린더, 시간대 선택, 신청 폼.
- `src/features/admin/*`: 로그인, 대시보드, 예약 목록, 차단 일정, 시간대 관리.
- `src/App.tsx`: browser routes 조립.
- `src/styles.css`: 디자인 토큰, 반응형·접근성 규칙.
- `tests/*.test.ts`: pure domain/API unit tests.
- `scripts/contract-smoke.mjs`: 빌드 결과에 Secret 또는 기존 앱 endpoint가 없는지 검사.
- `wrangler.toml`: Worker assets, D1 binding, cron과 환경 변수 이름만 정의.

### Task 1: 기존 예약 시스템을 아카이브 브랜치로 보존

**Files:**
- Create: `/Users/taejun-yun/Documents/Codex/APyoga_app/docs/archive/2026-07-26-reservation-system-handoff.md`
- Modify: `/Users/taejun-yun/Documents/Codex/APyoga_app/docs/audits/2026-07-10-public-home/*.png` (Git 추적 추가만)

**Interfaces:**
- Consumes: `codex/design-ux-consistency-fixes`의 HEAD 및 `docs/audits/`.
- Produces: `origin/archive/reservation-system-2026-07-26`.

- [ ] **Step 1: 아카이브 대상만 있는지 확인한다**

Run: `git -C /Users/taejun-yun/Documents/Codex/APyoga_app status --short`

Expected: `docs/audits/`만 추적되지 않은 상태다.

- [ ] **Step 2: 인계 문서를 추가한다**

Create the file with this exact content:

```markdown
# 예약 시스템 아카이브 인계

기준 브랜치: `archive/reservation-system-2026-07-26`

이 저장소는 A.P YOGA의 기존 회원·수련 예약·CRM·Capacitor 앱을 보존한다. 공간 대관 서비스는 별도 `apyoga_space` 저장소와 `ap-yoga-space` Worker에서 운영한다.

보존 리소스는 Cloudflare Pages `ap-yoga-reservation-crm`, D1 `ap-yoga-reservation-crm`, `api.apyoga.co.kr`, 기존 Secret이다. 이 브랜치는 해당 리소스를 변경하거나 삭제하지 않는다.

복구할 때는 이 브랜치에서 `cd web-pwa-legacy && npm ci && npm run typecheck && npm run build`를 실행한다. 공개 도메인을 되돌려야 하면 Cloudflare에서 `apyoga.co.kr`, `www.apyoga.co.kr`을 기존 Pages 프로젝트에 다시 연결하고 HTTPS와 `/api/health`를 확인한다.
```

- [ ] **Step 3: 아카이브를 커밋하고 원격에 보존한다**

Run:

```bash
git -C /Users/taejun-yun/Documents/Codex/APyoga_app add docs/audits docs/archive/2026-07-26-reservation-system-handoff.md
git -C /Users/taejun-yun/Documents/Codex/APyoga_app diff --cached --check
git -C /Users/taejun-yun/Documents/Codex/APyoga_app commit -m "예약 시스템 아카이브 기준 저장"
git -C /Users/taejun-yun/Documents/Codex/APyoga_app branch archive/reservation-system-2026-07-26
git -C /Users/taejun-yun/Documents/Codex/APyoga_app push origin archive/reservation-system-2026-07-26
git -C /Users/taejun-yun/Documents/Codex/APyoga_app ls-remote --heads origin archive/reservation-system-2026-07-26
```

Expected: 마지막 명령이 SHA와 `refs/heads/archive/reservation-system-2026-07-26`을 출력한다.

### Task 2: Worker, React, D1 개발 기반을 만든다

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.ts`, `postcss.config.js`, `index.html`, `.gitignore`, `wrangler.toml`
- Create: `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/worker/env.ts`, `src/worker/index.ts`, `scripts/contract-smoke.mjs`
- Test: `tests/contract.test.ts`

**Interfaces:**
- Consumes: Node 20+, Wrangler 로그인, D1 database ID.
- Produces: `npm run build`, `npm run test`, `npm run dev`, `npm run deploy` scripts; Worker binding `env.DB` and static asset fallback.

- [ ] **Step 1: Vite와 Cloudflare 의존성을 설치한다**

Run:

```bash
cd /Users/taejun-yun/Documents/Codex/apyoga_space
npm create vite@latest . -- --template react-ts
npm install
npm install -D tailwindcss@3.4.17 postcss autoprefixer vitest @cloudflare/workers-types wrangler@4
npx tailwindcss init -p
```

Expected: React TypeScript Vite 프로젝트와 lock file이 생성된다.

- [ ] **Step 2: Worker 환경 타입의 실패 테스트를 작성한다**

Create `tests/contract.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { requiredSecretNames } from "../src/worker/env";

describe("Worker configuration contract", () => {
  it("requires only the new service bindings", () => {
    expect(requiredSecretNames).toEqual([
      "RESEND_API_KEY",
      "ADMIN_EMAIL",
      "ADMIN_PASSWORD_HASH",
      "SESSION_SECRET",
      "TURNSTILE_SECRET_KEY",
    ]);
  });
});
```

Run: `npm run test -- --run tests/contract.test.ts`

Expected: FAIL because `src/worker/env.ts` does not exist.

- [ ] **Step 3: Worker config와 환경 타입을 구현한다**

Create `src/worker/env.ts`:

```ts
export const requiredSecretNames = [
  "RESEND_API_KEY", "ADMIN_EMAIL", "ADMIN_PASSWORD_HASH", "SESSION_SECRET", "TURNSTILE_SECRET_KEY",
] as const;

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  RESEND_API_KEY: string;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD_HASH: string;
  SESSION_SECRET: string;
  TURNSTILE_SECRET_KEY: string;
  PUBLIC_TURNSTILE_SITE_KEY: string;
  ADMIN_NOTIFICATION_EMAIL: string;
  EMAIL_FROM: string;
  SITE_URL: string;
}
```

Set `wrangler.toml` to this shape, replacing only the D1 ID returned by `wrangler d1 create ap-yoga-space`:

```toml
name = "ap-yoga-space"
main = "src/worker/index.ts"
compatibility_date = "2026-07-26"
workers_dev = true

[assets]
directory = "./dist"
binding = "ASSETS"
run_worker_first = ["/api/*"]

[[d1_databases]]
binding = "DB"
database_name = "ap-yoga-space"
database_id = "<created-d1-id>"
migrations_dir = "migrations"

[vars]
PUBLIC_TURNSTILE_SITE_KEY = ""
ADMIN_NOTIFICATION_EMAIL = "apyoga.app@gmail.com"
EMAIL_FROM = "A.P YOGA <no-reply@apyoga.co.kr>"
SITE_URL = "https://apyoga.co.kr"

[triggers]
crons = ["0 3 * * *"]
```

Create `src/worker/index.ts`:

```ts
import type { Env } from "./env";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
```

- [ ] **Step 4: 테스트와 기본 빌드를 통과시킨다**

Add scripts `"test": "vitest"`, `"build": "tsc -b && vite build"`, `"dev": "vite"`, `"deploy": "npm run build && wrangler deploy"` to `package.json`, then run:

```bash
npm run test -- --run tests/contract.test.ts
npm run build
```

Expected: test passes and `dist/` exists.

- [ ] **Step 5: 기반 작업을 커밋한다**

Run: `git add . && git commit -m "공간 대관 Worker와 React 기반 구성"`

Expected: no secret file is staged.

### Task 3: D1 스키마와 예약 가능 상태 계산을 구현한다

**Files:**
- Create: `migrations/0001_initial.sql`, `src/types.ts`, `src/worker/availability.ts`, `src/worker/bookings.ts`
- Test: `tests/availability.test.ts`, `tests/booking-status.test.ts`

**Interfaces:**
- Produces: `BookingStatus`, `TimeSlot`, `AvailabilityDay`; `getMonthlyAvailability(db, year, month)`, `getDateAvailability(db, date)`, `createBooking(db, input)`.

- [ ] **Step 1: 날짜 상태 규칙의 실패 테스트를 작성한다**

Create `tests/booking-status.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { activeBookingStatuses, isBlockingStatus } from "../src/worker/bookings";

describe("booking status", () => {
  it("blocks only pending and approved reservations", () => {
    expect(activeBookingStatuses).toEqual(["pending", "approved"]);
    expect(isBlockingStatus("pending")).toBe(true);
    expect(isBlockingStatus("approved")).toBe(true);
    expect(isBlockingStatus("rejected")).toBe(false);
    expect(isBlockingStatus("cancelled")).toBe(false);
  });
});
```

Run: `npm run test -- --run tests/booking-status.test.ts`

Expected: FAIL because the booking module does not exist.

- [ ] **Step 2: D1 migration을 작성한다**

Create `migrations/0001_initial.sql` with `bookings`, `time_slots`, `blocked_slots`, `admin_sessions`, `email_deliveries`. Use this exact active-booking index:

```sql
CREATE UNIQUE INDEX idx_bookings_active_date_slot
ON bookings (booking_date, time_slot_id)
WHERE status IN ('pending', 'approved');
```

Seed this exact data in the same migration:

```sql
INSERT INTO time_slots (id, label, start_time, end_time, is_active, display_order) VALUES
  ('morning', '오전', '09:00', '12:00', 1, 1),
  ('afternoon', '오후', '13:00', '16:00', 1, 2),
  ('evening', '저녁', '17:00', '20:00', 1, 3);
```

- [ ] **Step 3: domain types와 상태 helpers를 구현한다**

Create `src/types.ts` with:

```ts
export type BookingStatus = "pending" | "approved" | "rejected" | "cancelled" | "completed";
export type TimeSlot = { id: string; label: string; startTime: string; endTime: string; isActive: boolean; displayOrder: number };
export type AvailabilitySlot = TimeSlot & { available: boolean; reason?: "past" | "booked" | "blocked" | "inactive" };
```

Create `src/worker/bookings.ts` with:

```ts
import type { BookingStatus } from "../types";
export const activeBookingStatuses: BookingStatus[] = ["pending", "approved"];
export const isBlockingStatus = (status: BookingStatus) => activeBookingStatuses.includes(status);
```

- [ ] **Step 4: D1에 마이그레이션하고 테스트한다**

Run:

```bash
npm run test -- --run tests/booking-status.test.ts
npx wrangler d1 migrations apply ap-yoga-space --local
npx wrangler d1 execute ap-yoga-space --local --command "SELECT id, label FROM time_slots ORDER BY display_order"
```

Expected: test passes; query returns morning, afternoon, evening.

- [ ] **Step 5: 스키마 작업을 커밋한다**

Run: `git add migrations src/types.ts src/worker/bookings.ts tests && git commit -m "공간 대관 예약 데이터 모델 추가"`

### Task 4: 공개 예약 API와 이메일 알림을 구현한다

**Files:**
- Create: `src/worker/http.ts`, `src/worker/validation.ts`, `src/worker/email.ts`, `src/worker/routes/public.ts`, `src/worker/router.ts`
- Modify: `src/worker/index.ts`, `src/worker/availability.ts`, `src/worker/bookings.ts`
- Test: `tests/validation.test.ts`, `tests/email.test.ts`

**Interfaces:**
- Produces: `POST /api/bookings`, `GET /api/availability`, `GET /api/availability/:date`.

- [ ] **Step 1: 신청 입력 검증의 실패 테스트를 작성한다**

Create `tests/validation.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { parseBookingRequest } from "../src/worker/validation";

describe("parseBookingRequest", () => {
  it("accepts the minimum valid inquiry", () => {
    expect(parseBookingRequest({ name: "김요가", phone: "010-1234-5678", email: "guest@example.com", bookingDate: "2026-08-10", timeSlotId: "morning", guestCount: 4, purpose: "워크숍", requestMessage: "", privacyConsent: true, termsConsent: true, website: "" }).name).toBe("김요가");
  });
  it("rejects an unchecked consent and honeypot", () => {
    expect(() => parseBookingRequest({ name: "김", phone: "x", email: "bad", bookingDate: "", timeSlotId: "", guestCount: 0, purpose: "", privacyConsent: false, termsConsent: false, website: "bot" })).toThrow();
  });
});
```

- [ ] **Step 2: 서버 검증과 중복 저장을 구현한다**

`parseBookingRequest` must trim strings, enforce name length 2–80, phone length 8–24, a basic email pattern, guest count 1–100, purpose length 2–240, message length <= 2000, both consent booleans true and `website === ""`.

`POST /api/bookings` must verify Turnstile before insert, use `DB.prepare(...).bind(...)`, map the D1 unique constraint to HTTP `409` with `{ "error": "이미 신청된 시간대입니다." }`, and return `201` with `{ "bookingId": string, "status": "pending" }`.

- [ ] **Step 3: Resend 전달 기록을 구현한다**

Implement `sendEmail(env, delivery)` in `src/worker/email.ts` by POSTing JSON to `https://api.resend.com/emails` with `Authorization: Bearer ${env.RESEND_API_KEY}`. Persist a `pending` delivery row before calling Resend; set it to `sent` with a timestamp for a 2xx response, otherwise `failed` with an error message that excludes the API key.

Send a manager email to `env.ADMIN_NOTIFICATION_EMAIL` and a receipt to the applicant after a successful insert. Do not throw after database storage merely because either message fails.

- [ ] **Step 4: route contract를 통과시킨다**

Add an in-memory D1 mock test for a duplicate insert returning `409`, then run:

```bash
npm run test -- --run tests/validation.test.ts tests/email.test.ts
npx wrangler d1 migrations apply ap-yoga-space --local
npm run build
```

Expected: invalid inputs do not reach D1; email failure leaves the booking status pending.

- [ ] **Step 5: 공개 API를 커밋한다**

Run: `git add src/worker tests && git commit -m "공간 대관 신청과 이메일 알림 추가"`

### Task 5: 관리자 인증과 운영 API를 구현한다

**Files:**
- Create: `src/worker/admin-auth.ts`, `src/worker/routes/admin.ts`
- Modify: `src/worker/router.ts`, `src/worker/bookings.ts`, `src/worker/email.ts`
- Test: `tests/admin-auth.test.ts`, `tests/admin-bookings.test.ts`

**Interfaces:**
- Produces: session-protected `/api/admin/*`, `requireAdmin(request, env)`, booking mutation endpoints.

- [ ] **Step 1: 인증 경계의 실패 테스트를 작성한다**

Create `tests/admin-auth.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { parseAdminCookie } from "../src/worker/admin-auth";

describe("admin cookie", () => {
  it("extracts only the named session value", () => {
    expect(parseAdminCookie("theme=dark; ap_space_admin=abc; other=x")).toBe("abc");
    expect(parseAdminCookie("theme=dark")).toBeNull();
  });
});
```

- [ ] **Step 2: 세션과 로그인 API를 구현한다**

Implement `parseAdminCookie(cookie: string | null): string | null`, password verification against `ADMIN_PASSWORD_HASH`, an opaque random session ID stored with an expiry, and a `Set-Cookie` value containing `HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=28800`.

Implement `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/session`. All non-login `/api/admin/*` routes must return `401` before any D1 business query if the session is absent or expired.

- [ ] **Step 3: 운영 mutation API를 구현한다**

Implement list/detail/filter booking reads; `approve`, `reject`, `cancel`, `complete`; `GET/POST/DELETE blocked-slots`; `GET/PATCH time-slots`. Every status mutation updates `updated_at`, stores administrator notes or rejection reason where supplied, and queues an email delivery without rolling back a valid state change if email fails.

- [ ] **Step 4: 인증과 상태 변경 테스트를 통과시킨다**

Run:

```bash
npm run test -- --run tests/admin-auth.test.ts tests/admin-bookings.test.ts
npm run build
```

Expected: missing cookie is rejected, expired sessions are rejected, and approved bookings are unavailable to public callers.

- [ ] **Step 5: 관리자 API를 커밋한다**

Run: `git add src/worker tests && git commit -m "대관 관리자 인증과 운영 API 추가"`

### Task 6: 공개 예약 UI와 관리자 화면을 구현한다

**Files:**
- Create: `src/lib/api.ts`, `src/features/public/BookingCalendar.tsx`, `src/features/public/TimeSlotSelector.tsx`, `src/features/public/BookingForm.tsx`, `src/features/public/HomePage.tsx`
- Create: `src/features/admin/AdminLoginPage.tsx`, `src/features/admin/AdminDashboardPage.tsx`, `src/features/admin/BookingList.tsx`, `src/features/admin/BlockedSlotsPanel.tsx`, `src/features/admin/TimeSlotsPanel.tsx`
- Modify: `src/App.tsx`, `src/styles.css`
- Test: `tests/public-ui-contract.test.ts`

**Interfaces:**
- Consumes: public/admin REST API JSON and `BookingStatus`, `TimeSlot`, `AvailabilitySlot` types.
- Produces: `/` landing+booking flow and `/admin` operational application.

- [ ] **Step 1: public flow UI contract의 실패 테스트를 작성한다**

Create `tests/public-ui-contract.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { bookingFieldNames } from "../src/features/public/BookingForm";

describe("booking form", () => {
  it("collects the required minimum fields", () => {
    expect(bookingFieldNames).toEqual(["name", "phone", "email", "guestCount", "purpose", "requestMessage", "privacyConsent", "termsConsent", "turnstileToken", "website"]);
  });
});
```

- [ ] **Step 2: 공개 페이지와 예약 UI를 구현한다**

`HomePage` renders hero, about, gallery, guide and a `#booking` section. `BookingCalendar` disables past and unavailable days; `TimeSlotSelector` exposes availability as text plus color; `BookingForm` exports the `bookingFieldNames` array from the test and submits only after a date, time slot, consent and Turnstile token exist. Include a hidden `website` input with `tabIndex={-1}` and `autoComplete="off"`.

Show inline field errors and a live-region success/error message. Use semantic labels, 44px minimum target sizes, keyboard-operable calendar controls and no auto-playing gallery.

- [ ] **Step 3: 관리자 UI를 구현한다**

`AdminLoginPage` sends credentials to the login API. `AdminDashboardPage` loads pending, today, monthly approved summary and recent rows. `BookingList` provides status filter, details, administrator note, approval/decline/cancel/complete actions. `BlockedSlotsPanel` blocks full days or one time slot. `TimeSlotsPanel` edits label, time, active flag and display order.

`App.tsx` uses a lightweight pathname switch: `/admin` renders the login/dashboard shell; all other paths render `HomePage`. It does not include old member, teacher, CRM or mobile routes.

- [ ] **Step 4: UI tests and production build를 통과시킨다**

Run:

```bash
npm run test -- --run tests/public-ui-contract.test.ts
npm run build
```

Expected: the required form field contract passes and the production build compiles without the existing app's source code.

- [ ] **Step 5: UI를 커밋한다**

Run: `git add src tests && git commit -m "공간 대관 예약과 관리자 화면 구현"`

### Task 7: 개인정보 정리, Secret 설정, 검증과 독립 배포를 마친다

**Files:**
- Create: `src/worker/cleanup.ts`, `README.md`, `.dev.vars.example`
- Modify: `src/worker/index.ts`, `scripts/contract-smoke.mjs`, `package.json`
- Test: `tests/cleanup.test.ts`

**Interfaces:**
- Produces: scheduled 1-year cleanup; reproducible local/remote setup; separate Worker preview deployment.

- [ ] **Step 1: 1년 보관 정리 규칙의 실패 테스트를 작성한다**

Create `tests/cleanup.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { retentionCutoff } from "../src/worker/cleanup";

describe("retentionCutoff", () => {
  it("subtracts exactly one calendar year", () => {
    expect(retentionCutoff(new Date("2027-07-26T03:00:00Z"))).toBe("2026-07-26T03:00:00.000Z");
  });
});
```

- [ ] **Step 2: cleanup과 Secret example을 구현한다**

Create `retentionCutoff(now: Date): string` and `cleanupExpiredBookings(db, now)` that deletes delivery records for bookings older than the cutoff, then deletes those bookings. Invoke it from the Worker `scheduled` handler.

Create `.dev.vars.example` containing only names and safe placeholder values:

```text
RESEND_API_KEY=replace-with-a-new-resend-key
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD_HASH=replace-with-password-hash
SESSION_SECRET=replace-with-random-secret
TURNSTILE_SECRET_KEY=replace-with-turnstile-secret
```

Do not create `.dev.vars` from the user-provided key and ensure `.gitignore` includes `.dev.vars`.

- [ ] **Step 3: contract smoke와 full test suite를 통과시킨다**

Make `scripts/contract-smoke.mjs` fail if `dist/` contains `RESEND_API_KEY`, `api.apyoga.co.kr`, `ap-yoga-reservation-crm`, or the raw `re_` key pattern. Then run:

```bash
npm run test -- --run
npm run build
node scripts/contract-smoke.mjs
git diff --check
```

Expected: all commands exit 0; no secret or old-service integration is in the build.

- [ ] **Step 4: D1, secrets and preview Worker를 configure한다**

Run:

```bash
npx wrangler d1 create ap-yoga-space
npx wrangler d1 migrations apply ap-yoga-space --remote
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put ADMIN_EMAIL
npx wrangler secret put ADMIN_PASSWORD_HASH
npx wrangler secret put SESSION_SECRET
npx wrangler secret put TURNSTILE_SECRET_KEY
npm run deploy
```

Expected: each secret command accepts the value through its prompt without echoing it; deploy returns an `*.workers.dev` preview URL.

- [ ] **Step 5: preview E2E와 production domain transition을 검증한다**

On the preview URL, submit a unique booking, verify one D1 booking plus `email_deliveries` records, log in at `/admin`, approve it, and verify the same date/slot becomes unavailable publicly.

Only after this passes, attach `apyoga.co.kr` and `www.apyoga.co.kr` as Worker Custom Domains. Before attaching, remove their current Pages custom-domain bindings; do not change `api.apyoga.co.kr`. Verify `https://apyoga.co.kr/`, `https://www.apyoga.co.kr/`, `/admin`, `POST /api/bookings`, and an old member route no longer serves the existing app.

- [ ] **Step 6: handoff 문서와 source를 commit/push한다**

Document the preview URL, D1 name, secret names (not values), custom-domain switch timestamp and rollback action in `README.md`. Then run:

```bash
git add .
git commit -m "공간 대관 예약 서비스 배포 준비 완료"
git remote add origin <new-homepage-repository-url>
git push -u origin main
```

Expected: new service source is independently versioned. Verify the remote URL before adding it; never overwrite an existing remote.

## Plan Self-Review

- Public home, availability, booking, D1 persistence, email, admin approvals, blocks and time slots are implemented in Tasks 3–6.
- Worker/D1/Secret separation and the previous app archive are handled by Tasks 1–2 and 7.
- The only deferred operational inputs are external control-plane values: a new Resend key, a verified sender, Turnstile site/secret keys, an administrator password hash, and the Git remote URL. The implementation contains no fake secret value and can be built locally without them.
- The plan intentionally omits membership, payment, CRM, existing D1, and `api.apyoga.co.kr` use.
