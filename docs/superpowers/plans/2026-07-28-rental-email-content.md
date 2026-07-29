# Rental Email Content Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Send useful, status-specific rental emails to applicants and detailed new-request notifications to the administrator.

**Architecture:** Add a focused email-content module that turns booking data and status into subjects and text bodies. The public booking route and the admin status route will pass complete booking details to this module while continuing to use the existing `sendEmail()` delivery and failure isolation.

**Tech Stack:** TypeScript, Vitest, Cloudflare Worker, Resend.

## Global Constraints

- Keep the existing plain-text Resend transport and email delivery logging.
- Include the existing Kakao channel URL in every applicant email.
- Never let a delivery failure undo booking creation or a status update.
- Do not add customer account, booking lookup, or HTML email functionality.

---

### Task 1: Build status-specific rental email content

**Files:**
- Create: `src/worker/rental-email-content.ts`
- Test: `tests/rental-email-content.test.ts`

**Interfaces:**
- Produces `RentalEmailBooking`, `applicantRentalEmail(event, booking, rejectionReason?)`, and `adminRentalRequestEmail(booking)`.
- Consumes no Worker bindings and returns `{ subject: string; text: string }`.

- [ ] **Step 1: Write failing content tests**

```ts
expect(applicantRentalEmail("booking_received", booking).text).toContain("2026-08-10 · 10:00–12:00");
expect(adminRentalRequestEmail(booking).text).toContain("연락처: 010-0000-0000");
expect(applicantRentalEmail("booking_rejected", booking, "운영상 이용이 어렵습니다.").text).toContain("안내 사유: 운영상 이용이 어렵습니다.");
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/rental-email-content.test.ts`

Expected: FAIL because the content module does not exist.

- [ ] **Step 3: Implement minimal content builders**

Use Korean subject lines for received, approved, rejected, and cancelled events. Include name, date/time, guest count, purpose, and Kakao link in applicant messages; include phone, email, and request message in the administrator message. Add a rejection-reason row only for non-empty input.

- [ ] **Step 4: Run content tests to verify they pass**

Run: `npm test -- --run tests/rental-email-content.test.ts`

Expected: PASS.

### Task 2: Connect template data to booking creation and status changes

**Files:**
- Modify: `src/worker/router.ts`
- Modify: `src/worker/routes/admin-space.ts`
- Modify: `tests/admin-space.test.ts`
- Test: `tests/router-email-content.test.ts`

**Interfaces:**
- `sendBookingReceivedEmails()` accepts the parsed `SpaceBookingInput` and created slot times.
- `applicantEmail()` accepts a full booking row and optional rejection reason.

- [ ] **Step 1: Write failing route-content tests**

```ts
expect(await capturedResendBody()).toContain("대관 목적: 워크숍");
expect(await capturedResendBody()).toContain("요청 사항: 프로젝터가 필요합니다.");
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- --run tests/router-email-content.test.ts tests/admin-space.test.ts`

Expected: FAIL because current routes only pass a booking date and status string.

- [ ] **Step 3: Implement route integration**

After creation, build applicant/admin email payloads from the parsed input plus selected slot start/end. On status changes, select the full booking row and pass the submitted rejection reason only for rejection. Preserve `Promise.all()` for the two receipt emails and existing `EmailDeliveryResult` responses.

- [ ] **Step 4: Run focused tests to verify they pass**

Run: `npm test -- --run tests/rental-email-content.test.ts tests/router-email-content.test.ts tests/admin-space.test.ts tests/email.test.ts`

Expected: PASS.

### Task 3: Verify and deploy

**Files:**
- Modify: `docs/superpowers/plans/2026-07-28-rental-email-content.md` (check completed steps)

- [ ] **Step 1: Run complete verification**

Run: `npm test -- --run && npm run build`

Expected: all tests pass and the production bundle builds.

- [ ] **Step 2: Deploy while retaining existing Worker secrets**

Run: `npm exec -- wrangler deploy --keep-vars`

Expected: Worker deployment returns a version ID and both production routes.
