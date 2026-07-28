# Admin bulk save Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let administrators save rental time slots, weekly schedules, and class descriptions by section or all together.

**Architecture:** Each editor owns its draft. A shared registration type exposes a dirty flag and section save function to the dashboard. The dashboard saves dirty sections in deterministic order and stops on failure. Existing Worker APIs remain unchanged.

**Tech Stack:** React 19, TypeScript, Vitest, Cloudflare Workers.

## Global Constraints

- Booking approvals, blocks, and photo-import apply stay immediate actions.
- Do not create database migrations or Worker endpoints.
- Use existing per-row APIs so validation and audits remain intact.
- Preserve unrelated dirty worktree changes.

---

### Task 1: Save orchestration helper

**Files:** Create `src/features/admin/admin-save-registry.ts`; create `tests/admin-save-registry.test.ts`.

**Interfaces:** Export `adminSaveSectionOrder = ["timeSlots", "classSchedule", "classDefinitions"] as const`; `AdminSaveSection`; `AdminSaveRegistration = { dirty: boolean; save: () => Promise<void> }`; and `saveDirtyAdminSections(registrations)`.

- [ ] Write Vitest cases that prove dirty sections save in listed order, clean sections are skipped, and a rejected first save prevents later saves.
- [ ] Run `npm test -- --run tests/admin-save-registry.test.ts`; expect the new module import to fail.
- [ ] Implement `saveDirtyAdminSections` with a `for...of adminSaveSectionOrder` loop that awaits each dirty registration and returns saved section IDs.
- [ ] Re-run the focused test; expect PASS.
- [ ] Commit helper and test only with `2026-07-28 어드민 저장 상태 등록 추가`.

### Task 2: Draft-based weekly schedule and class descriptions

**Files:** Modify `src/features/admin/ClassContentManager.tsx`; modify `tests/admin-class-ui.test.ts`.

**Interfaces:** Accept `onRegisterSave(section: AdminSaveSection, registration: AdminSaveRegistration): void`; export `classContentSaveSections = ["classSchedule", "classDefinitions"] as const`.

- [ ] Add a failing test for the two exported section IDs, then run `npm test -- --run tests/admin-class-ui.test.ts`; expect a missing-export failure.
- [ ] Replace automatic row persistence with local schedule and definition draft arrays. New rows use temporary local IDs; deleted server rows are recorded until saved.
- [ ] Implement group save: calculate creates, changed rows, and deletes; use existing add, patch, and delete callbacks sequentially; reload only after group success; clear only that group dirty state.
- [ ] Add `이 섹션 저장`, dirty count/status, and saving state in both group headers. Register each group’s live `{ dirty, save }` function.
- [ ] Re-run class UI and registry tests; expect PASS. Commit only this task as `2026-07-28 수업 섹션 저장 추가`.

### Task 3: Draft-based rental time slots

**Files:** Modify `src/features/admin/RentalCalendar.tsx`; modify `tests/admin-class-ui.test.ts`.

**Interfaces:** Accept `onRegisterSave("timeSlots", registration)` and export `rentalCalendarSaveSection = "timeSlots"`.

- [ ] Add a failing export contract test and run `npm test -- --run tests/admin-class-ui.test.ts`; expect missing-export failure.
- [ ] Lift SlotEditor values into a calendar-level draft map. SlotEditor only emits changes; remove its network save button.
- [ ] Implement `시간대 저장` to PATCH only changed slot drafts via existing `onSaveSlot`, reload after all succeed, and retain drafts if one request fails.
- [ ] Register the time-slot section, expose dirty count and saving state, then run focused tests; expect PASS. Commit as `2026-07-28 대관 시간대 섹션 저장 추가`.

### Task 4: Dashboard-wide save and verification

**Files:** Modify `src/features/admin/AdminRentalDashboard.tsx`, `src/styles.css`, and `tests/admin-class-ui.test.ts`.

**Interfaces:** Export `allAdminChangesSavedMessage(saved: AdminSaveSection[]): string`; render `변경사항 전체 저장` in the admin header.

- [ ] Add a failing message test for two saved sections, then run the focused UI test; expect missing-export failure.
- [ ] Store child registrations in the dashboard. On global save call `saveDirtyAdminSections`, disable while no section is dirty or while saving, preserve drafts on error, and use an aria-live success message on completion.
- [ ] Style global/section save controls with existing underline buttons, disabled state, and mobile wrapping.
- [ ] Run `npm test -- --run`, `npm run build`, `npm run contract:smoke`, and `git diff --check`; expect all to pass.
- [ ] Run `npm exec -- wrangler --version`, deploy with `npm exec -- wrangler deploy --keep-vars`, then `curl -fsSI https://apyoga.co.kr/`; expect deploy success and HTTP 200.
- [ ] Commit implementation-only files as `2026-07-28 어드민 전체 저장 추가`.
