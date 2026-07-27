# Task 2 Report — Public Class Content API Integration

## Status

Completed on `feature/space-rental-booking`.

## Files

- Added `src/features/classes/public-class-content.ts`: seeded static content,
  response validation, the one-request-per-mounted-landing hook, and schedule-line
  formatting.
- Added `tests/public-class-content.test.ts`: formatting and offline-fallback
  contract coverage.
- Updated `src/App.tsx` and the schedule/classes consumers to share one content
  state. `ThisWeek` accepts the same state for its existing public use, while the
  current landing layout continues to render its existing scroll overlay.
- Updated `src/components/ThisWeek.tsx`, `src/components/ScrollScheduleOverlay.tsx`,
  and `src/components/ClassAccordion.tsx` to render API-backed content.
- Updated `src/styles.css` so each schedule cell preserves multi-line formatted
  content.

## TDD evidence

1. Added the two focused tests required by the brief before implementation.
2. Ran `npm test -- --run tests/public-class-content.test.ts`; it failed as
   expected because `src/features/classes/public-class-content.ts` did not exist.
3. Implemented the minimum shared loader and consumer wiring.
4. Ran the requested green verification successfully.

## Fetch, state, and fallback behavior

- `usePublicClassContent()` begins with the seeded static weekly schedule and class
  descriptions, so first paint and every failure path retain the established public
  content.
- On a mounted landing page it requests only `GET /api/classes/content` once.
  Rental and admin paths do not start this request.
- The response must contain exactly seven distinct weekday columns plus valid
  schedule items and class definitions before it replaces fallback state. The
  frontend derives display labels when the existing public API omits its optional
  day label.
- Network failures, non-OK responses, malformed responses, and unmounts all retain
  safe static content. Empty API weekday cells display `수업 안내 없음` and preserve
  accessibility as visible text.
- `BOOK A CLASS` still invokes only the existing `수업 예약 준비 중` notice; no class
  booking, payment, membership, legacy APyoga, or external API integration was
  added.

## Verification

- RED: `npm test -- --run tests/public-class-content.test.ts` failed because the
  loader module was missing.
- GREEN: `npm test -- --run tests/public-class-content.test.ts tests/landing-contract.test.ts`
  passed: 2 files, 4 tests.
- `npm run build` passed.
- `git diff --check` passed.

## Commit

- `메인 수업 콘텐츠 공개 API 연동`.

## Concerns

- The Task 1 API returns weekday indexes and items but currently has no `day`
  property despite the frontend interface in the brief listing one. The loader
  intentionally derives MON–SUN labels from the retained static content, preserving
  compatibility without requiring an API change.

## P1 StrictMode request deduplication (2026-07-27)

- Added a per-hook-mount request dedupe to `usePublicClassContent()`. Its cleanup
  releases the in-flight request on the next microtask: React StrictMode's immediate
  development replay re-acquires the same request, while an actual unmount or a
  public-to-non-public route transition clears it before a later page can reuse it.
  The existing mounted guard, validated response behavior, and static fallback remain
  unchanged.
- TDD RED: `npm test -- --run tests/public-class-content.test.ts` failed because
  `createPublicClassContentRequestDedupe` was not implemented.
- GREEN: `npm test -- --run tests/public-class-content.test.ts` passed (3 tests);
  `npm test -- --run tests/public-class-content.test.ts tests/landing-contract.test.ts`
  passed (2 files, 5 tests); `npm run build` passed.
- No booking, payment, member, or legacy integration was added.

## P1 public-route stale-content reset (2026-07-27)

- `usePublicClassContent()` now restores `staticPublicClassContent` both when the
  hook is disabled on rental/admin routes and when an enabled public hook cleans
  up. This prevents prior API data from appearing during a subsequent public-page
  request while retaining the existing StrictMode in-flight request dedupe.
- TDD RED: focused hook lifecycle tests failed because neither route disable nor
  cleanup reset the retained stale content.
- GREEN: `npm test -- --run tests/public-class-content.test.ts` passed (5 tests);
  `npm test -- --run tests/public-class-content.test.ts tests/landing-contract.test.ts`
  passed (2 files, 7 tests); `npm run build` passed.
