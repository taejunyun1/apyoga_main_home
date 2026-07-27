# Task 1 report — D1 class content and Worker API

## Files changed

- `migrations/0002_class_content.sql`: creates `class_schedule_items` and `class_definitions`, then seeds the current Monday–Sunday schedule copy and Hatha, Vinyasa, and Yin summaries.
- `src/types.ts`: adds `ClassScheduleItem` and `ClassDefinition`.
- `src/worker/class-content.ts`: exposes `getPublicClassContent(db)`, returning seven weekday columns and active class definitions.
- `src/worker/routes/admin-classes.ts`: authenticated class-content CRUD for schedule and definitions, including validation and audit logging.
- `src/worker/router.ts`: wires `GET /api/classes/content` and the admin class routes.
- `tests/class-content.test.ts`, `tests/admin-classes.test.ts`: focused public-content, authentication, audit, and validation coverage.

## TDD evidence

- RED: `npm test -- --run tests/class-content.test.ts tests/admin-classes.test.ts`
  - Failed as expected because `src/worker/class-content.ts` and `src/worker/routes/admin-classes.ts` did not exist.
- RED refinement: `npm test -- --run tests/admin-classes.test.ts`
  - Failed as expected: a title-only schedule PATCH returned `400` instead of `200`.
- GREEN: `npm test -- --run tests/class-content.test.ts tests/admin-classes.test.ts`
  - Passed: 2 files, 5 tests.
- Validation: `npx wrangler d1 migrations apply ap-yoga-space --local`
  - Passed: migrations `0001_space_rental.sql` and `0002_class_content.sql` applied locally.
- Build check: `npm run build`
  - Passed.

## Validation, authentication, and auditing

- Schedule validation enforces weekday `0..6`, optional `HH:MM` start time, title `1..120`, integer `displayOrder`, and boolean `isActive`.
- Definition validation enforces name `1..80`, summary `1..1000`, integer `displayOrder`, and boolean `isActive`.
- The admin handler checks the `ap_space_admin` session, and router access also requires an active admin session. All creates, updates, and deletes write `audit_logs` as actor type `admin`.
- UUIDs are generated server-side. No class booking, payment, membership, legacy application, external API, passwords, or external keys were added.

## Commit

- `217db072c434bd66419c389a13ec7647ccdff6f7` — `수업 콘텐츠 D1과 관리 API 추가`

## Concerns

- The shared worktree already had unrelated changes in `.superpowers/sdd/task-2-report.md` and untracked visual/browser artifacts; they were not staged or committed.

## Review follow-up — 2026-07-27

### Fixes

- Create audit JSON is now constructed solely from validated persisted fields; raw request bodies, caller IDs, and unknown fields are excluded.
- Every class schedule/definition create, update, and delete now sends its mutation and `audit_logs` insert through one D1 `batch`, so the two statements commit or roll back together.
- POST always creates a server UUID and ignores a caller-provided `id`.
- Schedule POST accepts an omitted `startTime` and persists `NULL`.

### TDD evidence

- RED: `npm test -- --run tests/admin-classes.test.ts`
  - Failed as expected: non-batched mutation/audit, omitted `startTime`, and caller-supplied ID regressions failed (4 failures).
- GREEN: `npm test -- --run tests/admin-classes.test.ts`
  - Passed: 1 file, 7 tests.
- Focused validation: `npm test -- --run tests/class-content.test.ts tests/admin-classes.test.ts`
  - Passed: 2 files, 8 tests.
- Build validation: `npm run build`
  - Passed.
- Migration validation: `npx wrangler d1 migrations apply ap-yoga-space --local`
  - Passed; no migrations pending.

### Fix commit

- `91e49fee6526ae290ad2fbb35d394ff461f608c6` — `수업 콘텐츠 감사 처리 보완`

## Review follow-up — POST field validation

### Fix

- POST defaults for `displayOrder` and `isActive` now apply only when their fields are `undefined`. Explicit `null` and wrong-type values remain invalid and return `400`.

### TDD evidence

- RED: `npm test -- --run tests/admin-classes.test.ts`
  - Failed as expected: POST requests with `{ displayOrder: "1" }` and `{ isActive: null }` returned `201` instead of `400`.
- GREEN: `npm test -- --run tests/admin-classes.test.ts`
  - Passed: 1 file, 9 tests.

### Fix commit

- `수업 콘텐츠 POST 유효성 검증 보완`

## Review follow-up — nonexistent class content writes

### Fix

- Schedule and definition `PATCH`/`DELETE` now return `404` when the requested ID does not exist.
- Each write and its audit insert remain in one D1 batch. Update audits are inserted only when the target exists after the update; delete audits are conditionally inserted before deletion in the same batch. This prevents false audit events for missing IDs while preserving atomic successful writes.

### TDD evidence

- RED: `npm test -- --run tests/admin-classes.test.ts`
  - Failed as expected: four missing-target schedule/definition `PATCH`/`DELETE` cases returned `200`/`204` rather than `404`.
- GREEN: `npm test -- --run tests/admin-classes.test.ts`
  - Passed: 1 file, 13 tests.
- Focused validation: `npm test -- --run tests/class-content.test.ts tests/admin-classes.test.ts`
  - Passed: 2 files, 14 tests.
- Build validation: `npm run build`
  - Passed.
