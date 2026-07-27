# 관리자 시간표 이미지 인식 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 관리자가 시간표 사진을 AI로 읽어 편집 가능한 초안을 만들고, 확인 뒤 주간 시간표를 전체 교체한다.

**Architecture:** Worker가 인증된 multipart 이미지 요청을 검사하고 OpenAI Responses API로 전달한다. AI JSON 결과는 Worker가 다시 검증해 브라우저 메모리의 초안으로 반환한다. 별도 bulk apply API만 D1 시간표를 바꾸고 감사 로그를 남긴다.

**Tech Stack:** React 19, TypeScript, Vitest, Cloudflare Workers, D1, OpenAI Responses API (`gpt-5.6-sol`), Wrangler.

## Global Constraints

- JPG, PNG, WEBP 한 장, 최대 5MB만 허용한다.
- 원본 이미지와 분석 초안은 저장하지 않는다.
- `OPENAI_API_KEY`는 Worker Secret으로만 읽으며 코드·D1·응답·로그에 노출하지 않는다.
- import와 apply는 인증된 관리자 세션에서만 가능하다.
- 최종 적용 전에는 기존 시간표를 변경하지 않는다.
- apply는 `class_schedule_items` 전체를 교체하고 `class_schedule_bulk_replaced` 감사 로그를 남긴다.
- 종료 시간·기간·난이도는 현 모델에 저장하지 않고 `weekday`, `startTime`, `title`, `displayOrder`만 저장한다.
- 수업 예약·결제·회원·기존 예약 서비스 연동은 추가하지 않는다.

---

### Task 1: 이미지 분석 Worker API

**Files:**
- Create: `src/worker/schedule-image-import.ts`, `tests/schedule-image-import.test.ts`
- Modify: `src/worker/env.ts`, `src/worker/routes/admin-classes.ts`, `.dev.vars.example`

**Interfaces:**
- Produces `ScheduleImportItem` and `analyzeScheduleImage(file, apiKey, fetcher)`.
- Adds authenticated `POST /api/admin/classes/schedule/import` returning `{ items: ScheduleImportItem[] }`.

- [ ] **Step 1: Write failing tests**

```ts
it("rejects a PDF without calling OpenAI", async () => {
  await expect(analyzeScheduleImage(new File(["x"], "schedule.pdf", { type: "application/pdf" }), "key", fetch)).rejects.toThrow("JPG, PNG 또는 WEBP");
});

it("returns validated items from the OpenAI JSON response", async () => {
  await expect(analyzeScheduleImage(pngFile, "key", fakeOpenAiFetch(validResponse))).resolves.toEqual([
    { weekday: 1, startTime: "06:10", title: "새벽요가 · 시은", displayOrder: 1 },
  ]);
});
```

- [ ] **Step 2: Confirm RED**

Run: `npm test -- --run tests/schedule-image-import.test.ts`

Expected: FAIL because the import module does not exist.

- [ ] **Step 3: Implement validation and vision request**

```ts
export const SCHEDULE_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const acceptedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function analyzeScheduleImage(file: File, apiKey: string, fetcher = fetch): Promise<ScheduleImportItem[]> {
  if (!acceptedImageTypes.has(file.type)) throw new Error("JPG, PNG 또는 WEBP 이미지만 올릴 수 있습니다.");
  if (file.size === 0 || file.size > SCHEDULE_IMAGE_MAX_BYTES) throw new Error("이미지는 5MB 이하만 올릴 수 있습니다.");
  if (!apiKey) throw new Error("AI 분석 키가 설정되지 않았습니다.");
  // base64 data URL → POST /v1/responses with store:false, input_image detail:original, and strict items JSON schema
}
```

Use model `gpt-5.6-sol`. The prompt must say to omit unreadable or ambiguous entries, never invent values, and return only weekday 0–6, `HH:MM`, title 1–120, integer order. Parse only completed JSON output and revalidate every value.

- [ ] **Step 4: Add guarded route and Secret type**

```ts
if (request.method === "POST" && url.pathname === "/api/admin/classes/schedule/import") {
  const image = (await request.formData()).get("image");
  if (!(image instanceof File)) return json({ error: "시간표 이미지를 선택해 주세요." }, 400);
  return json({ items: await analyzeScheduleImage(image, env.OPENAI_API_KEY) });
}
```

Add `OPENAI_API_KEY: string` to `Env` and only `OPENAI_API_KEY=` to `.dev.vars.example`.

- [ ] **Step 5: Verify GREEN and commit**

Run: `npm test -- --run tests/schedule-image-import.test.ts tests/admin-classes.test.ts && npm run build`

Expected: format, size, Secret, malformed AI response, authentication, and build checks pass.

```bash
git add src/worker tests/schedule-image-import.test.ts .dev.vars.example
git commit -m "시간표 이미지 AI 분석 API 추가"
```

### Task 2: 전체 교체 API와 감사 로그

**Files:**
- Create: `tests/admin-schedule-import.test.ts`
- Modify: `src/worker/routes/admin-classes.ts`

**Interfaces:**
- Adds authenticated `PUT /api/admin/classes/schedule` accepting `{ items: ScheduleImportItem[] }`.

- [ ] **Step 1: Write failing bulk apply tests**

```ts
it("replaces all schedule rows and writes one audit event", async () => {
  const response = await handleAdminClassesRequest(putRequest({ items: [mondayItem, tuesdayItem] }), env);
  expect(response?.status).toBe(200);
  expect(await classRowCount(db)).toBe(2);
  expect(await latestAuditAction(db)).toBe("class_schedule_bulk_replaced");
});

it("does not change existing rows when an item has an invalid time", async () => {
  expect((await handleAdminClassesRequest(putRequest({ items: [{ ...mondayItem, startTime: "25:99" }] }), env))?.status).toBe(400);
  expect(await classRowCount(db)).toBe(1);
});
```

- [ ] **Step 2: Confirm RED**

Run: `npm test -- --run tests/admin-schedule-import.test.ts`

Expected: FAIL because `PUT /api/admin/classes/schedule` does not exist.

- [ ] **Step 3: Implement atomic replacement**

```ts
await env.DB.batch([
  env.DB.prepare("DELETE FROM class_schedule_items"),
  ...items.map((item) => env.DB.prepare(
    "INSERT INTO class_schedule_items (id, weekday, start_time, title, display_order, is_active) VALUES (?, ?, ?, ?, ?, 1)",
  ).bind(crypto.randomUUID(), item.weekday, item.startTime, item.title, item.displayOrder)),
  env.DB.prepare("INSERT INTO audit_logs (id, actor_type, action, entity_type, entity_id, details_json) VALUES (?, 'admin', 'class_schedule_bulk_replaced', 'class_schedule', 'weekly-schedule', ?)")
    .bind(crypto.randomUUID(), JSON.stringify({ itemCount: items.length, source: "image_import" })),
]);
```

Require 1–50 items and validate all items before constructing the batch. Audit JSON must not contain images, API keys, or raw model output.

- [ ] **Step 4: Verify GREEN and commit**

Run: `npm test -- --run tests/admin-schedule-import.test.ts tests/admin-classes.test.ts`

Expected: replacement, audit, invalid input, and existing CRUD checks pass.

```bash
git add src/worker/routes/admin-classes.ts tests/admin-schedule-import.test.ts
git commit -m "시간표 일괄 적용과 감사 로그 추가"
```

### Task 3: 업로드·편집·적용 어드민 UI

**Files:**
- Create: `src/features/admin/ScheduleImageImport.tsx`, `tests/admin-schedule-image-import-ui.test.ts`
- Modify: `src/features/admin/AdminRentalDashboard.tsx`, `src/styles.css`, `README.md`

**Interfaces:**
- `ScheduleImageImport` accepts `onAnalyze(file): Promise<ScheduleImportItem[]>` and `onApply(items): Promise<void>`.
- Exports `scheduleImageImportActions` for the UI contract.

- [ ] **Step 1: Write failing UI contract**

```ts
import { scheduleImageImportActions } from "../src/features/admin/ScheduleImageImport";

it("keeps analysis, edit, delete, add, and explicit apply actions", () => {
  expect(scheduleImageImportActions).toEqual(["analyze", "editDraft", "deleteDraft", "addDraft", "applyAll"]);
});
```

- [ ] **Step 2: Confirm RED**

Run: `npm test -- --run tests/admin-schedule-image-import-ui.test.ts`

Expected: FAIL because `ScheduleImageImport` does not exist.

- [ ] **Step 3: Implement the in-memory draft UI**

```tsx
<form onSubmit={analyze} className="schedule-image-import">
  <label>시간표 사진<input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectImage} /></label>
  <button type="submit" disabled={!file || analyzing}>시간표 분석</button>
</form>
```

Render successful drafts with weekday, native time, title, order, add/delete/edit controls; use `role="alert"` for failures. `전체 시간표로 적용` must display a Korean confirmation explaining it replaces the saved schedule; clear image and draft only after a successful apply.

- [ ] **Step 4: Connect dashboard APIs**

```ts
async function analyzeScheduleImage(file: File) {
  const form = new FormData();
  form.set("image", file);
  return (await request<{ items: AdminClassScheduleItem[] }>("/api/admin/classes/schedule/import", { method: "POST", body: form })).items;
}

async function applyImportedSchedule(items: AdminClassScheduleItem[]) {
  await request("/api/admin/classes/schedule", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items }) });
  await reload(true);
}
```

Place the component above `ClassContentManager`; do not manually set multipart `Content-Type`.

- [ ] **Step 5: Verify GREEN and commit**

Run: `npm test -- --run tests/admin-schedule-image-import-ui.test.ts tests/admin-class-ui.test.ts && npm run build`

Expected: draft UI and existing class manager pass with a production bundle.

```bash
git add src/features/admin src/styles.css README.md tests/admin-schedule-image-import-ui.test.ts
git commit -m "관리자 시간표 이미지 인식 화면 추가"
```

### Task 4: Deployment verification

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Confirm only the configured Secret name**

Run: `npx wrangler secret list`

Expected: `OPENAI_API_KEY` appears without a value.

- [ ] **Step 2: Run complete verification**

Run: `npm test -- --run && npm run build && npm run contract:smoke && git diff --check`

Expected: all checks pass and booking/legacy guards remain active.

- [ ] **Step 3: Deploy and live-smoke safely**

Run: `npm exec -- wrangler deploy`

Expected: Worker deployment completes with existing dashboard Secrets preserved. At `/admin`, upload a schedule image, confirm a draft appears, then cancel it first to prove no schedule changes without apply. Apply only after verifying every extracted row.

## Plan Self-Review

- Task 1 covers non-persistent image analysis and Secret handling.
- Task 2 covers prevalidated atomic replacement and audit logging.
- Task 3 requires human review before any data-changing request.
- Task 4 checks secret configuration, regression suite, and the deployed flow.
