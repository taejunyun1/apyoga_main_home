# 관리자 수업 콘텐츠 관리 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 관리자가 메인 This Week 일정과 Classes 소개를 `/admin`에서 수정하고, 공개 랜딩이 DB의 최신 콘텐츠를 표시하게 한다.

**Architecture:** D1의 `class_schedule_items`와 `class_definitions`가 수업 콘텐츠의 유일한 원본이 된다. Worker는 공개 읽기 API와 관리자 CRUD API를 제공하며, React 공개 컴포넌트와 관리자 수업 관리 섹션은 이 API를 사용한다.

**Tech Stack:** React 19, TypeScript, Vitest, Cloudflare Workers, D1, Wrangler.

## Global Constraints

- 수업 예약·결제·회원·기존 `APyoga_app` 또는 `api.apyoga.co.kr` 연동은 만들지 않는다.
- 수업 콘텐츠 변경은 인증된 관리자 세션으로만 가능하며 `audit_logs`에 남긴다.
- 공개 화면은 API 오류 시 현재 정적 문구를 유지해 레이아웃을 깨지 않는다.
- 관리자 비밀번호와 외부 키는 코드·D1·브라우저에 저장하지 않는다.

---

### Task 1: D1 수업 콘텐츠 모델과 Worker API

**Files:**
- Create: `migrations/0002_class_content.sql`, `src/worker/class-content.ts`, `src/worker/routes/admin-classes.ts`, `tests/class-content.test.ts`, `tests/admin-classes.test.ts`
- Modify: `src/types.ts`, `src/worker/router.ts`

**Interfaces:**
- Produces `ClassScheduleItem`, `ClassDefinition`, `getPublicClassContent(db)`, `GET /api/classes/content`.
- Produces protected `GET|POST|PATCH|DELETE /api/admin/classes/schedule` and `/api/admin/classes/definitions`.

- [ ] **Step 1: Write failing public-content tests**

```ts
it("groups active schedule items into seven weekday columns", async () => {
  const content = await getPublicClassContent(db);
  expect(content.week).toHaveLength(7);
  expect(content.week[1].items[0]).toMatchObject({ startTime: "06:10", title: "Morning practice" });
});
```

- [ ] **Step 2: Run the focused test and confirm RED**

Run: `npm test -- --run tests/class-content.test.ts`

Expected: FAIL because `getPublicClassContent` and the new tables do not exist.

- [ ] **Step 3: Add migration and public query model**

```sql
CREATE TABLE class_schedule_items (
  id TEXT PRIMARY KEY,
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_time TEXT,
  title TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE class_definitions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  summary TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

Seed Monday–Sunday with the existing schedule copy and Hatha, Vinyasa, Yin with the existing summaries. Return all seven columns even where a day has no active item.

- [ ] **Step 4: Add protected CRUD tests and implementation**

```ts
it("rejects unauthenticated schedule changes", async () => {
  const response = await handleAdminClassesRequest(new Request("https://example.test/api/admin/classes/schedule", { method: "POST" }), env);
  expect(response?.status).toBe(401);
});

it("writes an audit event after an admin creates a class definition", async () => {
  // authenticated fixture creates a definition then asserts audit_logs action class_definition_created
});
```

Validate weekday `0..6`, `HH:MM` time when present, title 1–120, name 1–80, summary 1–1000, integer `displayOrder`, and boolean `isActive`. Create UUIDs server-side and write `audit_logs` for every create, update, and delete.

- [ ] **Step 5: Wire router and verify GREEN**

```ts
if (request.method === "GET" && url.pathname === "/api/classes/content") {
  return json(await getPublicClassContent(db));
}
if (env && url.pathname.startsWith("/api/admin/classes/")) {
  return handleAdminClassesRequest(request, env);
}
```

Run: `npm test -- --run tests/class-content.test.ts tests/admin-classes.test.ts && npx wrangler d1 migrations apply ap-yoga-space --local`

Expected: focused tests pass and local migration creates both tables.

- [ ] **Step 6: Commit**

```bash
git add migrations src/worker src/types.ts tests
git commit -m "수업 콘텐츠 D1과 관리 API 추가"
```

### Task 2: 공개 메인 일정과 Classes의 DB 연동

**Files:**
- Create: `src/features/classes/public-class-content.ts`, `tests/public-class-content.test.ts`
- Modify: `src/components/ThisWeek.tsx`, `src/components/ScrollScheduleOverlay.tsx`, `src/components/ClassAccordion.tsx`, `src/content/siteContent.ts`

**Interfaces:**
- Consumes `GET /api/classes/content` response `{ week: Array<{ weekday: number; day: string; items: ClassScheduleItem[] }>; definitions: ClassDefinition[] }`.
- Produces `usePublicClassContent()` with seeded static fallback and `formatScheduleItems(items)`.

- [ ] **Step 1: Write failing fallback and formatting tests**

```ts
it("formats time and title on separate schedule lines", () => {
  expect(formatScheduleItems([{ startTime: "06:10", title: "Morning practice" }])).toBe("06:10 Morning practice");
});
it("uses static content when the public request fails", async () => {
  await expect(loadPublicClassContent(async () => { throw new Error("offline"); })).resolves.toEqual(staticPublicClassContent);
});
```

- [ ] **Step 2: Run focused test and confirm RED**

Run: `npm test -- --run tests/public-class-content.test.ts`

Expected: FAIL because the public content loader does not exist.

- [ ] **Step 3: Implement the shared loader**

Keep the current static weekly schedule and class descriptions as `staticPublicClassContent`. Fetch only once per mounted public page, validate the response shape before setting state, and preserve fallback on error.

- [ ] **Step 4: Update all public consumers**

Pass one `content` state from `App.tsx` into `ThisWeek`, `ScrollScheduleOverlay`, and `ClassAccordion`. Schedule cells render multiple formatted items with `white-space: pre-line`; empty cells render an accessible `수업 안내 없음` text. Classes render active API definitions without changing the existing "수업 예약 준비 중" interaction.

- [ ] **Step 5: Verify GREEN**

Run: `npm test -- --run tests/public-class-content.test.ts tests/landing-contract.test.ts && npm run build`

Expected: tests and build pass; source contains no booking endpoint or legacy API call.

- [ ] **Step 6: Commit**

```bash
git add src/components src/features/classes src/content src/App.tsx tests
git commit -m "메인 수업 콘텐츠 공개 API 연동"
```

### Task 3: 관리자 수업 관리 UI와 배포 검증

**Files:**
- Create: `src/features/admin/ClassContentManager.tsx`, `tests/admin-class-ui.test.ts`
- Modify: `src/features/admin/AdminRentalDashboard.tsx`, `src/styles.css`, `README.md`

**Interfaces:**
- Consumes authenticated admin class APIs from Task 1.
- Produces `ClassContentManager` with schedule and definition CRUD forms.

- [ ] **Step 1: Write failing admin UI contract**

```ts
import { classContentAdminActions } from "../src/features/admin/ClassContentManager";

it("keeps the required admin content actions", () => {
  expect(classContentAdminActions).toEqual(["addSchedule", "saveSchedule", "deleteSchedule", "addDefinition", "saveDefinition", "deleteDefinition"]);
});
```

- [ ] **Step 2: Run focused test and confirm RED**

Run: `npm test -- --run tests/admin-class-ui.test.ts`

Expected: FAIL because `ClassContentManager` does not exist.

- [ ] **Step 3: Implement the manager**

Render a `수업 관리` section below the rental operations. Use weekday select (월–일), native time input, title/name/summary inputs, public checkbox, numeric ordering, and explicit 추가·저장·삭제 buttons. Disable the changed row while saving, show errors in a `role="alert"`, and call the existing dashboard reload after successful mutations.

- [ ] **Step 4: Integrate and style**

Fetch administrator class content in the existing dashboard `reload` Promise.all, pass state and mutation callbacks into `ClassContentManager`, and add responsive admin styles matching existing border/sage design. Do not change rental dashboard controls.

- [ ] **Step 5: Run complete verification and remote migration**

Run:

```bash
npm test -- --run
npm run build
npm run contract:smoke
npx wrangler d1 migrations apply ap-yoga-space --remote
git diff --check
```

Expected: all tests pass, build passes, migration succeeds, and no secret/legacy/booking integration is added.

- [ ] **Step 6: Commit and deploy only after verification**

```bash
git add src tests README.md migrations
git commit -m "관리자 수업 콘텐츠 편집 추가"
npm exec -- wrangler deploy
```

Then verify `GET /api/classes/content` returns seven weekday columns and `/admin` can update a test item before removing that test item.

## Plan Self-Review

- Task 1 covers persistence, validation, public read, authenticated CRUD, and audit logs.
- Task 2 updates both schedule presentations and Classes while retaining the no-booking boundary and fallback.
- Task 3 provides the requested admin editing experience and checks the production D1 migration before deployment.
