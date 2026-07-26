# 대체됨: A.P YOGA 랜딩 및 공간 대관 MVP Implementation Plan

> 이 계획은 통합 운영 플랫폼 설계를 전제로 작성됐다. 무료 대관 MVP와 기존 수업 예약 API 어댑터 원칙을 반영한 새 계획이 이를 대체한다.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 독립 A.P YOGA 운영 플랫폼의 첫 출시로 랜딩, 공간 대관 신청, 이메일 알림과 관리자 운영을 만든다.

**Architecture:** `ap-yoga-space` Worker가 React 정적 자산과 `/api/*`를 제공한다. 신규 D1에는 `space_` 대관 도메인과 공통 감사·이메일 기반만 만들며, 향후 요가 CRM 테이블과 기능은 구현하지 않는다.

**Tech Stack:** React 19, TypeScript 5, Vite 6, Tailwind CSS 3, Vitest 2, Cloudflare Workers/D1, Turnstile, Resend, Wrangler 4.38.

## Global Constraints

- `/Users/taejun-yun/Documents/Codex/apyoga_space`만 수정하며 기존 `APyoga_app` 코드·D1·API·Secret을 사용하지 않는다.
- Worker와 D1 이름은 `ap-yoga-space`, D1 binding은 `DB`다.
- 이번 단계의 테이블은 `space_bookings`, `space_time_slots`, `space_blocked_slots`, `admin_sessions`, `email_deliveries`, `audit_logs`뿐이다.
- `pending`·`approved` 대관은 날짜와 시간대별 DB partial unique index로 하나만 허용한다.
- 비밀 값은 Git·소스·브라우저 번들에 저장하지 않는다. 관리자 알림은 `apyoga.app@gmail.com`으로 보낸다.
- 개인정보는 1년 뒤 cron에서 삭제한다.
- `api.apyoga.co.kr`, 기존 Pages/D1, 기존 도메인 연결은 수동 전환 전까지 바꾸지 않는다.

---

### Task 1: 대관 D1 모델과 가용성 규칙

**Files:**
- Create: `migrations/0001_space_rental.sql`, `src/types.ts`, `src/worker/availability.ts`, `src/worker/space-bookings.ts`
- Test: `tests/space-bookings.test.ts`, `tests/availability.test.ts`

**Interfaces:**
- Produces: `SpaceBookingStatus`, `SpaceTimeSlot`, `getMonthAvailability`, `getDateAvailability`, `createSpaceBooking`.

- [ ] **Step 1: 상태 규칙 실패 테스트를 작성한다**

```ts
import { expect, it } from "vitest";
import { activeSpaceBookingStatuses, blocksSpaceSlot } from "../src/worker/space-bookings";

it("blocks only pending and approved space bookings", () => {
  expect(activeSpaceBookingStatuses).toEqual(["pending", "approved"]);
  expect(blocksSpaceSlot("pending")).toBe(true);
  expect(blocksSpaceSlot("rejected")).toBe(false);
});
```

Run: `npm run test -- --run tests/space-bookings.test.ts`

Expected: FAIL because the module does not exist.

- [ ] **Step 2: migration과 타입을 구현한다**

Create the six allowed tables. The migration must include:

```sql
CREATE UNIQUE INDEX idx_space_bookings_active_date_slot
ON space_bookings (booking_date, time_slot_id)
WHERE status IN ('pending', 'approved');

INSERT INTO space_time_slots (id, label, start_time, end_time, is_active, display_order) VALUES
 ('morning','오전','09:00','12:00',1,1),
 ('afternoon','오후','13:00','16:00',1,2),
 ('evening','저녁','17:00','20:00',1,3);
```

Create this public type contract:

```ts
export type SpaceBookingStatus = "pending" | "approved" | "rejected" | "cancelled" | "completed";
export const activeSpaceBookingStatuses: SpaceBookingStatus[] = ["pending", "approved"];
export const blocksSpaceSlot = (status: SpaceBookingStatus) => activeSpaceBookingStatuses.includes(status);
```

- [ ] **Step 3: local D1과 테스트를 통과시킨다**

Run: `npm run test -- --run tests/space-bookings.test.ts tests/availability.test.ts && npx wrangler d1 migrations apply ap-yoga-space --local`

Expected: tests pass and the local database contains morning, afternoon, evening slots.

- [ ] **Step 4: 커밋한다**

Run: `git add migrations src/types.ts src/worker tests && git commit -m "공간 대관 데이터 모델 추가"`

### Task 2: 공개 대관 API와 이메일

**Files:**
- Create: `src/worker/http.ts`, `src/worker/validation.ts`, `src/worker/email.ts`, `src/worker/routes/public.ts`, `src/worker/router.ts`
- Modify: `src/worker/index.ts`
- Test: `tests/public-booking.test.ts`, `tests/validation.test.ts`

**Interfaces:**
- Produces: `GET /api/space/availability`, `GET /api/space/availability/:date`, `POST /api/space/bookings`.

- [ ] **Step 1: 입력 검증 실패 테스트를 작성한다**

```ts
import { expect, it } from "vitest";
import { parseSpaceBooking } from "../src/worker/validation";

it("requires valid input, consent and empty honeypot", () => {
  expect(() => parseSpaceBooking({ name:"김", phone:"x", email:"bad", bookingDate:"", timeSlotId:"", guestCount:0, purpose:"", privacyConsent:false, termsConsent:false, website:"bot" })).toThrow();
});
```

- [ ] **Step 2: route와 메일 전달을 구현한다**

Validate name 2–80, phone 8–24, email, guest count 1–100, purpose 2–240, message <= 2000, both consents and an empty honeypot. Verify Turnstile before inserting. Convert a unique-constraint collision to 409 JSON.

`sendEmail` creates an `email_deliveries` record before POSTing to `https://api.resend.com/emails`; 2xx marks it `sent`, all other outcomes mark it `failed`. Store a valid booking even if manager notification or applicant receipt fails.

- [ ] **Step 3: 검증하고 커밋한다**

Run: `npm run test -- --run tests/public-booking.test.ts tests/validation.test.ts && npm run build`

Expected: duplicate is 409 and mail failure retains a pending booking.

Run: `git add src/worker tests && git commit -m "공간 대관 신청 API와 이메일 알림 추가"`

### Task 3: 관리자 대관 API

**Files:**
- Create: `src/worker/admin-auth.ts`, `src/worker/routes/admin-space.ts`
- Modify: `src/worker/router.ts`, `src/worker/space-bookings.ts`, `src/worker/email.ts`
- Test: `tests/admin-auth.test.ts`, `tests/admin-space.test.ts`

**Interfaces:**
- Produces: session-protected `/api/admin/space/*` plus login/logout/session routes.

- [ ] **Step 1: 인증 실패 테스트를 작성한다**

```ts
import { expect, it } from "vitest";
import { parseAdminCookie } from "../src/worker/admin-auth";

it("extracts only the isolated session cookie", () => {
  expect(parseAdminCookie("theme=x; ap_space_admin=abc")).toBe("abc");
  expect(parseAdminCookie(null)).toBeNull();
});
```

- [ ] **Step 2: 인증·운영 route를 구현한다**

Create an expiring `admin_sessions` record after verifying `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH`. Send `HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=28800`; reject missing/expired sessions with 401 before business reads.

Implement list/detail/filter, approve/reject/cancel/complete, full-day or slot block, and slot label/time/active/order edit. Every mutation updates timestamps, writes `audit_logs`, then attempts email.

- [ ] **Step 3: 검증하고 커밋한다**

Run: `npm run test -- --run tests/admin-auth.test.ts tests/admin-space.test.ts && npm run build`

Expected: unauthenticated requests are 401 and approved slots become unavailable.

Run: `git add src/worker tests && git commit -m "공간 대관 관리자 운영 API 추가"`

### Task 4: 랜딩과 공개 대관 UI

**Files:**
- Create: `src/content/siteContent.ts`, `src/features/public/HomePage.tsx`, `src/features/public/Gallery.tsx`, `src/features/public/BookingCalendar.tsx`, `src/features/public/TimeSlotSelector.tsx`, `src/features/public/SpaceBookingForm.tsx`
- Modify: `src/App.tsx`, `src/styles.css`
- Test: `tests/public-ui-contract.test.ts`

**Interfaces:**
- Produces: public landing plus `#space-booking` flow using Task 2 API.

- [ ] **Step 1: form contract 실패 테스트를 작성한다**

```ts
import { expect, it } from "vitest";
import { spaceBookingFieldNames } from "../src/features/public/SpaceBookingForm";

it("keeps the required public fields", () => {
  expect(spaceBookingFieldNames).toEqual(["name","phone","email","guestCount","purpose","requestMessage","privacyConsent","termsConsent","turnstileToken","website"]);
});
```

- [ ] **Step 2: public UI를 구현한다**

Render Hero, space information, gallery, use guide, confirmed contact email and booking section. Use local approved images, useful alt text, keyboard dialog gallery, no auto-play carousel. Calendar disables past/unavailable dates; slot availability uses text and color; the form shows inline errors and live-region outcomes.

- [ ] **Step 3: 검증하고 커밋한다**

Run: `npm run test -- --run tests/public-ui-contract.test.ts && npm run build`

Expected: public booking contract passes and no member/class/membership route appears.

Run: `git add src tests public && git commit -m "A.P YOGA 랜딩과 공간 대관 화면 구현"`

### Task 5: 관리자 UI, retention, preview deployment

**Files:**
- Create: `src/features/admin/AdminLoginPage.tsx`, `src/features/admin/AdminSpaceDashboard.tsx`, `src/features/admin/SpaceBookingList.tsx`, `src/features/admin/SpaceSchedulePanel.tsx`, `src/worker/cleanup.ts`, `.dev.vars.example`, `README.md`
- Modify: `src/App.tsx`, `src/worker/index.ts`, `scripts/contract-smoke.mjs`, `wrangler.toml`
- Test: `tests/cleanup.test.ts`

**Interfaces:**
- Produces: `/admin`, daily retention cleanup and preview-first deployment instructions.

- [ ] **Step 1: retention 실패 테스트를 작성한다**

```ts
import { expect, it } from "vitest";
import { retentionCutoff } from "../src/worker/cleanup";

it("uses one calendar year", () => {
  expect(retentionCutoff(new Date("2027-07-26T03:00:00Z"))).toBe("2026-07-26T03:00:00.000Z");
});
```

- [ ] **Step 2: dashboard와 cleanup을 구현한다**

`/admin` renders login or dashboard based on session. Dashboard shows pending/today/monthly/recent data, status actions, blocks and slots. `cleanupExpiredBookings` deletes related delivery/audit records before bookings older than the cutoff and is called by the scheduled Worker handler.

- [ ] **Step 3: Secret·배포 문서를 구현한다**

`.dev.vars.example` names only `RESEND_API_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`, `TURNSTILE_SECRET_KEY`. README documents local tests, D1 create/migrate, interactive secret entry, preview test, custom-domain change and rollback. No secret value is written.

- [ ] **Step 4: 전체 검증과 preview를 수행한다**

Run: `npm run test -- --run && npm run build && npm run contract:smoke && git diff --check`

Expected: all pass and build contains no `RESEND_API_KEY`, `api.apyoga.co.kr`, or `ap-yoga-reservation-crm`.

Create the D1 database, add new secrets interactively, deploy a `workers.dev` preview, then validate submit→email record→admin approval→availability. Attach `apyoga.co.kr` and `www.apyoga.co.kr` only after preview passes; do not change `api.apyoga.co.kr`.

- [ ] **Step 5: 커밋한다**

Run: `git add . && git commit -m "공간 대관 MVP 배포 준비 완료"`

## Plan Self-Review

- Tasks 1–3 deliver only the `space_` booking domain and its operational APIs.
- Task 4 delivers the launch landing; Task 5 completes UI, privacy retention and safe deployment.
- Future yoga routes and CRM are protected by naming and table boundaries, not speculative implementation.
