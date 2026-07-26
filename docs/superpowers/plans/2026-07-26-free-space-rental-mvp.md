# A.P YOGA 무료 공간 대관 MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 디자인 명세를 반영한 A.P YOGA 랜딩 페이지와 무료 Cloudflare 기반 공간 대관 MVP를 만든다.

**Architecture:** `ap-yoga-space` Worker가 Vite React 빌드와 `/api/*`를 같은 출처에서 제공한다. 신규 D1에는 `space_` 대관 테이블, 관리자 세션, 이메일 전달·감사 로그만 저장한다. 기존 수업 예약 서비스는 이번 코드에 연결하지 않고, 2단계 API 어댑터를 위한 문서 경계만 유지한다.

**Tech Stack:** React 19, TypeScript 5, Vite 6, Tailwind CSS 3, Vitest 2, Cloudflare Workers/D1, Turnstile, Resend, Wrangler 4.38.

## Global Constraints

- 기존 `APyoga_app`, `api.apyoga.co.kr`, 기존 Pages/D1/Secret은 수정·호출·복사하지 않는다.
- Worker/D1 이름은 `ap-yoga-space`; D1 binding은 `DB`다.
- D1에는 `space_time_slots`, `space_bookings`, `space_blocked_slots`, `admin_sessions`, `email_deliveries`, `audit_logs`만 만든다.
- 동시 대관은 `pending`, `approved`에 대한 날짜·시간대 partial unique index로 차단한다.
- 1단계는 수업 예약·회원·수강권·결제·Durable Object·기존 서비스 API 어댑터를 구현하지 않는다.
- Hero, This Week, Studio, Classes, Rental, Footer는 제공된 디자인 토큰·레이아웃을 따른다. 수업 영역에는 실제 예약 버튼을 만들지 않는다.
- `RESEND_API_KEY`, 관리자 자격 증명, Turnstile 비밀 키는 코드·Git·브라우저 번들에 저장하지 않는다.

---

### Task 1: 대관 데이터 모델과 Worker API 기반

**Files:**
- Create: `migrations/0001_space_rental.sql`, `src/types.ts`, `src/worker/space-bookings.ts`, `src/worker/availability.ts`, `src/worker/validation.ts`, `src/worker/router.ts`
- Modify: `src/worker/index.ts`
- Test: `tests/space-bookings.test.ts`, `tests/validation.test.ts`

**Interfaces:**
- Produces: `SpaceBookingStatus`, `SpaceTimeSlot`, `getDateAvailability`, `createSpaceBooking`, `GET /api/space/availability/:date`, `POST /api/space/bookings`.

- [ ] **Step 1: 상태·입력 검증 실패 테스트를 작성한다**

```ts
import { expect, it } from "vitest";
import { activeSpaceBookingStatuses } from "../src/worker/space-bookings";
import { parseSpaceBooking } from "../src/worker/validation";

it("blocks only active rental statuses", () => {
  expect(activeSpaceBookingStatuses).toEqual(["pending", "approved"]);
});
it("rejects invalid consent and a honeypot value", () => {
  expect(() => parseSpaceBooking({ name:"김", phone:"x", email:"bad", bookingDate:"", timeSlotId:"", guestCount:0, purpose:"", privacyConsent:false, termsConsent:false, website:"bot" })).toThrow();
});
```

- [ ] **Step 2: migration과 domain helpers를 구현한다**

Create only the six allowed tables. Include exactly:

```sql
CREATE UNIQUE INDEX idx_space_bookings_active_date_slot
ON space_bookings (booking_date, time_slot_id)
WHERE status IN ('pending', 'approved');

INSERT INTO space_time_slots (id,label,start_time,end_time,is_active,display_order) VALUES
 ('morning','오전','09:00','12:00',1,1),
 ('afternoon','오후','13:00','16:00',1,2),
 ('evening','저녁','17:00','20:00',1,3);
```

Validate name 2–80, phone 8–24, email, guest count 1–100, purpose 2–240, message <= 2000, two consent booleans and an empty honeypot. Map D1 unique collisions to HTTP 409.

- [ ] **Step 3: local D1과 focused tests를 실행한다**

Run: `npm run test -- --run tests/space-bookings.test.ts tests/validation.test.ts && npx wrangler d1 migrations apply ap-yoga-space --local && npm run build`

Expected: tests pass; local D1 returns three time slots; build passes.

- [ ] **Step 4: 커밋한다**

Run: `git add migrations src/worker src/types.ts tests && git commit -m "공간 대관 데이터와 공개 API 기반 추가"`

### Task 2: 이메일, 관리자 인증과 대관 운영 API

**Files:**
- Create: `src/worker/email.ts`, `src/worker/admin-auth.ts`, `src/worker/routes/admin-space.ts`, `src/worker/cleanup.ts`
- Modify: `src/worker/router.ts`, `src/worker/index.ts`
- Test: `tests/email.test.ts`, `tests/admin-auth.test.ts`, `tests/admin-space.test.ts`, `tests/cleanup.test.ts`

**Interfaces:**
- Produces: Resend delivery log, `/api/admin/login|logout|session`, protected booking/block/slot routes, scheduled 1-year cleanup.

- [ ] **Step 1: email·session·retention 실패 테스트를 작성한다**

```ts
import { expect, it } from "vitest";
import { parseAdminCookie } from "../src/worker/admin-auth";
import { retentionCutoff } from "../src/worker/cleanup";

it("extracts only the admin session", () => {
  expect(parseAdminCookie("x=1; ap_space_admin=abc")).toBe("abc");
});
it("uses a one-year cutoff", () => {
  expect(retentionCutoff(new Date("2027-07-26T03:00:00Z"))).toBe("2026-07-26T03:00:00.000Z");
});
```

- [ ] **Step 2: delivery·admin·cleanup을 구현한다**

`sendEmail` inserts `email_deliveries`, calls Resend, then records `sent` or `failed`; booking state never rolls back because email fails. Login verifies Secret values and creates an opaque 8-hour session with `HttpOnly; Secure; SameSite=Strict; Path=/api/admin`. All admin business routes reject missing/expired sessions with 401.

Implement booking list/detail/filter, approve/reject/cancel/complete, block full day or one slot, slot label/time/active/order editing. Each mutation writes an `audit_logs` row and then attempts applicant email. Scheduled cleanup removes delivery/audit records before deleting personal bookings older than one year.

- [ ] **Step 3: focused verification과 커밋을 실행한다**

Run: `npm run test -- --run tests/email.test.ts tests/admin-auth.test.ts tests/admin-space.test.ts tests/cleanup.test.ts && npm run build`

Expected: absent session is 401; email failure retains booking; active approved slot is unavailable.

Run: `git add src/worker tests && git commit -m "공간 대관 관리자와 이메일 운영 추가"`

### Task 3: 디자인 시스템과 랜딩 구조

**Files:**
- Create: `src/content/siteContent.ts`, `src/components/SiteHeader.tsx`, `src/components/FullScreenMenu.tsx`, `src/components/HeroSection.tsx`, `src/components/ThisWeek.tsx`, `src/components/StudioSection.tsx`, `src/components/ClassAccordion.tsx`, `src/components/RentalSection.tsx`, `src/components/Footer.tsx`
- Modify: `src/App.tsx`, `src/styles.css`
- Test: `tests/landing-contract.test.ts`

**Interfaces:**
- Produces: landing sections and IDs `#studio`, `#schedule`, `#classes`, `#rental`, with an accessible menu and static class-information content only.

- [ ] **Step 1: visual content 계약 테스트를 작성한다**

```ts
import { expect, it } from "vitest";
import { landingSectionIds } from "../src/content/siteContent";

it("keeps the specified landing sections", () => {
  expect(landingSectionIds).toEqual(["schedule", "studio", "classes", "rental"]);
});
```

- [ ] **Step 2: design tokens와 컴포넌트를 구현한다**

Set `#faf9f6`, `#f3f2ee`, `#171717`, `#7c8872`, `#ffd34e`; use square surfaces and 1px rules. Header contains only brand, `BOOK A CLASS ↗` and MENU. The class CTA must announce `수업 예약 준비 중` rather than create a route or button.

Hero uses the provided large typography, 100svh desktop composition and real approved studio imagery. This Week uses the specified yellow gradient and 7-column desktop/vertical mobile information layout. Studio, Classes and Rental follow the provided left-text/right-image grid. Menu is a keyboard-dismissible ivory full-screen overlay.

- [ ] **Step 3: test와 build를 실행한다**

Run: `npm run test -- --run tests/landing-contract.test.ts && npm run build`

Expected: the contract passes; no class booking API or existing-service endpoint occurs in the bundle.

- [ ] **Step 4: 커밋한다**

Run: `git add src tests public && git commit -m "A.P YOGA 랜딩 디자인 시스템 구현"`

### Task 4: 스크롤 인터랙션과 접근 가능한 대관 UI

**Files:**
- Create: `src/components/ScrollScheduleOverlay.tsx`, `src/features/public/SpaceBookingCalendar.tsx`, `src/features/public/TimeSlotSelector.tsx`, `src/features/public/SpaceBookingForm.tsx`, `src/features/public/RentalPage.tsx`
- Modify: `src/App.tsx`, `src/styles.css`
- Test: `tests/public-rental-ui.test.ts`

**Interfaces:**
- Produces: Hero schedule overlay with reduced-motion fallback and `/reservation/rental` public application route.

- [ ] **Step 1: booking form contract 실패 테스트를 작성한다**

```ts
import { expect, it } from "vitest";
import { spaceBookingFieldNames } from "../src/features/public/SpaceBookingForm";

it("collects all rental fields", () => {
  expect(spaceBookingFieldNames).toEqual(["name","phone","email","guestCount","purpose","requestMessage","privacyConsent","termsConsent","turnstileToken","website"]);
});
```

- [ ] **Step 2: overlay와 대관 화면을 구현한다**

Use sticky Hero and a schedule panel that rises from the bottom without capturing scroll; reduced-motion uses normal document flow. On `/reservation/rental`, desktop uses 55% calendar and 45% day/slot/form; mobile stacks them. Past, blocked and active-booked slots are disabled with text as well as color. Form uses labels, inline errors, a live region, an invisible honeypot, Turnstile and POSTs to Task 1 API.

- [ ] **Step 3: 검증하고 커밋한다**

Run: `npm run test -- --run tests/public-rental-ui.test.ts && npm run build`

Expected: form contract passes and reduced-motion stylesheet contains no overlay transform animation.

Run: `git add src tests && git commit -m "대관 예약 화면과 스크롤 일정 오버레이 구현"`

### Task 5: 관리자 UI, security checks, preview release

**Files:**
- Create: `src/features/admin/AdminLoginPage.tsx`, `src/features/admin/AdminRentalDashboard.tsx`, `src/features/admin/RentalBookingList.tsx`, `src/features/admin/RentalCalendar.tsx`, `.dev.vars.example`, `README.md`
- Modify: `src/App.tsx`, `scripts/contract-smoke.mjs`, `wrangler.toml`
- Test: `tests/admin-ui-contract.test.ts`

**Interfaces:**
- Produces: `/admin` minimal operations UI and a reproducible preview-first deployment runbook.

- [ ] **Step 1: admin screen contract 실패 테스트를 작성한다**

```ts
import { expect, it } from "vitest";
import { adminRentalActions } from "../src/features/admin/AdminRentalDashboard";

it("keeps required rental operations", () => {
  expect(adminRentalActions).toEqual(["approve", "reject", "cancel", "complete", "block", "editSlot"]);
});
```

- [ ] **Step 2: admin UI와 runbook을 구현한다**

Dashboard shows pending/today/month counts, recent bookings, status actions, a monthly rental calendar, blocks and editable slots. `.dev.vars.example` names only required secrets. README documents `wrangler d1 create`, migration, interactive `wrangler secret put`, preview checks, custom-domain switch and rollback; it never includes a key value.

- [ ] **Step 3: final verification과 preview를 수행한다**

Run: `npm run test -- --run && npm run build && npm run contract:smoke && git diff --check`

Expected: all pass; bundle contains no secret, `api.apyoga.co.kr`, `ap-yoga-reservation-crm`, or class booking API.

Create new D1, set new Secrets interactively, deploy to Workers preview, and verify submit → D1/email delivery record → admin approval → unavailable slot. Attach `apyoga.co.kr` and `www.apyoga.co.kr` only after preview passes; never alter `api.apyoga.co.kr`.

- [ ] **Step 4: 커밋한다**

Run: `git add . && git commit -m "무료 공간 대관 MVP 배포 준비 완료"`

## Plan Self-Review

- Tasks 1–2 contain all operational persistence, email, audit, privacy and admin requirements.
- Tasks 3–4 implement the supplied visual design without pretending that class booking is live.
- Task 5 verifies the security boundary and does not change a production domain before preview success.
