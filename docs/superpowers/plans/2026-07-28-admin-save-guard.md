# Admin save guard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Warn before accidental navigation with unsaved admin changes and display the latest successful save time.

**Architecture:** Add pure helper functions for dirty-registration and Korean time display in the existing dashboard module. A dashboard effect adds a `beforeunload` listener only while any registered section is dirty. Existing successful mutations call one local timestamp setter.

**Tech Stack:** React 19, TypeScript, Vitest, browser `beforeunload` event.

## Global Constraints

- Use the native browser confirmation prompt; custom unload copy is not supported.
- Keep save time only for the active admin page session.
- Add no database schema, Worker route, or third-party service.
- Preserve unrelated dirty workspace changes.

---

### Task 1: Test and add save-guard helpers

**Files:** Modify `src/features/admin/AdminRentalDashboard.tsx`; modify `tests/admin-class-ui.test.ts`.

- [ ] Write failing tests for `shouldWarnBeforeAdminUnload(true) === true`, `shouldWarnBeforeAdminUnload(false) === false`, and `formatAdminSaveTime(new Date("2026-07-28T01:24:00Z")) === "10:24"` in Seoul time.
- [ ] Run `npm test -- --run tests/admin-class-ui.test.ts`; expect missing-export failure.
- [ ] Export the two minimal helpers; format with `Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false })`.
- [ ] Re-run the focused test; expect PASS.

### Task 2: Wire visible save time and unload protection

**Files:** Modify `src/features/admin/AdminRentalDashboard.tsx`; modify `src/styles.css`; modify `tests/admin-class-ui.test.ts`.

- [ ] Add a failing test for `lastAdminSaveMessage(new Date("2026-07-28T01:24:00Z"))` returning `"마지막 저장: 10:24"`.
- [ ] Run focused tests; expect missing-export failure.
- [ ] Add `lastSavedAt` state. Set it after successful booking actions, block add/remove, section/global saves, and imported schedule apply. Add a `beforeunload` effect that calls `event.preventDefault()` and assigns `event.returnValue = ""` only when `hasUnsavedChanges` is true.
- [ ] Render the save time alongside the existing header controls, using compact muted styling that wraps on mobile.
- [ ] Re-run `npm test -- --run tests/admin-class-ui.test.ts` and `npm run build`; expect PASS.

### Task 3: Verify and deploy

**Files:** No new production files.

- [ ] Run `npm test -- --run`, `npm run contract:smoke`, and `git diff --check`; expect all checks to pass.
- [ ] Run `npm exec -- wrangler --version`, deploy with `npm exec -- wrangler deploy --keep-vars`, and run `curl -fsSI https://apyoga.co.kr/`; expect deployment success and HTTP 200.
- [ ] Commit only files specific to this feature with message `2026-07-28 어드민 저장 보호 추가`.
