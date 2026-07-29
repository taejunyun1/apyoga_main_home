# Rental Guide and Admin Operations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the administrator publish selected space-rental guidance without exposing unconfirmed pricing, and make booking review filterable and exportable.

**Architecture:** Store one structured rental-guide record in D1 and expose separate public and authenticated admin API views. The landing page loads only public guide fields; the admin dashboard edits the whole guide through the existing save registry. Booking filters are executed by the existing admin API and CSV is generated in the browser from the filtered response.

**Tech Stack:** React 19, TypeScript, Vitest, Cloudflare Worker, D1, Wrangler.

## Global Constraints

- Keep price data non-public by default; render it only when it has text and its public toggle is on.
- Preserve the existing landing visual system, public booking flow, status actions, calendar blocks, and class-management flows.
- Require the existing admin session for every `/api/admin/space/*` mutation and full guide read.
- Use `apply_patch` for project file edits and stage only files created or changed for this feature.

---

### Task 1: Persist and serve rental guide data

**Files:**
- Create: `migrations/0003_space_rental_guide.sql`
- Create: `src/worker/rental-guide.ts`
- Modify: `src/worker/routes/admin-space.ts`
- Modify: `src/worker/router.ts`
- Modify: `src/types.ts`
- Test: `tests/rental-guide.test.ts`

**Interfaces:**
- Produces `RentalGuide`, `AdminRentalGuide`, `getPublicRentalGuide(db)`, `getAdminRentalGuide(db)`, and `saveRentalGuide(request, db)`.
- Produces `GET /api/space/guide`, `GET /api/admin/space/guide`, and `PUT /api/admin/space/guide`.
- Consumes `handleAdminSpaceRequest()` authentication from `src/worker/router.ts`.

- [ ] **Step 1: Write the failing public-guide test**

```ts
it("omits private and empty rental guide fields from the public guide", async () => {
  const guide = await getPublicRentalGuide(dbWithGuide({
    capacity: "12명", capacity_public: 1,
    pricing: "시간당 50,000원", pricing_public: 0,
    equipment: "", equipment_public: 1,
  }));

  expect(guide).toEqual({ capacity: "12명" });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/rental-guide.test.ts`

Expected: FAIL because `getPublicRentalGuide` and the guide schema do not exist.

- [ ] **Step 3: Add schema and minimal guide module**

```sql
CREATE TABLE space_rental_guide (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  capacity TEXT NOT NULL DEFAULT '', capacity_public INTEGER NOT NULL DEFAULT 1,
  available_hours TEXT NOT NULL DEFAULT '', available_hours_public INTEGER NOT NULL DEFAULT 1,
  equipment TEXT NOT NULL DEFAULT '', equipment_public INTEGER NOT NULL DEFAULT 1,
  location_note TEXT NOT NULL DEFAULT '', location_note_public INTEGER NOT NULL DEFAULT 1,
  policy_note TEXT NOT NULL DEFAULT '', policy_note_public INTEGER NOT NULL DEFAULT 1,
  pricing TEXT NOT NULL DEFAULT '', pricing_public INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO space_rental_guide (id) VALUES (1);
```

Implement `getPublicRentalGuide()` so it maps only non-empty fields whose matching `_public` column is `1`, and validates admin save bodies as strings up to 2,000 characters plus booleans.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/rental-guide.test.ts`

Expected: PASS.

- [ ] **Step 5: Add route tests and implementation**

```ts
it("rejects unauthenticated guide changes", async () => {
  const response = await handleApiRequest(new Request("https://example.test/api/admin/space/guide", {
    method: "PUT", body: JSON.stringify({ capacity: "12명", capacityPublic: true }),
  }), env);
  expect(response?.status).toBe(401);
});
```

Wire the public GET in `router.ts`; wire authenticated admin GET and PUT in `admin-space.ts`; include an audit entry for guide saves.

- [ ] **Step 6: Run focused API tests**

Run: `npm test -- --run tests/rental-guide.test.ts tests/admin-space.test.ts`

Expected: PASS.

### Task 2: Add public rental-guide rendering and admin editing

**Files:**
- Create: `src/features/public/rental-guide.ts`
- Create: `src/features/admin/RentalGuideManager.tsx`
- Modify: `src/components/RentalSection.tsx`
- Modify: `src/features/admin/AdminRentalDashboard.tsx`
- Modify: `src/features/admin/admin-save-registry.ts`
- Modify: `src/styles.css`
- Test: `tests/public-rental-guide.test.ts`
- Test: `tests/admin-rental-guide-ui.test.ts`

**Interfaces:**
- Consumes `RentalGuide` from `src/types.ts`, `GET /api/space/guide`, `GET /api/admin/space/guide`, and `PUT /api/admin/space/guide` from Task 1.
- Produces `usePublicRentalGuide()` and `RentalGuideManager`, registered under the `rentalGuide` admin save section.

- [ ] **Step 1: Write the failing public renderer test**

```ts
it("keeps rental price absent until an explicitly public price is returned", () => {
  expect(groupRentalGuide({ capacity: "12명" })).toEqual([
    { title: "공간 정보", entries: [{ label: "수용 인원", value: "12명" }] },
  ]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/public-rental-guide.test.ts`

Expected: FAIL because `groupRentalGuide` does not exist.

- [ ] **Step 3: Implement public guide loading and rendering**

```tsx
const groups = groupRentalGuide(guide);
return <>
  {/* existing rental split section */}
  {groups.length > 0 && <section className="rental-guide">{groups.map(renderGuideGroup)}</section>}
</>;
```

Group capacity and equipment under `공간 정보`; available hours, location, policy, and public price under `이용 안내`. Do not render an empty group. Keep a static empty fallback when the request fails.

- [ ] **Step 4: Run public renderer test to verify it passes**

Run: `npm test -- --run tests/public-rental-guide.test.ts`

Expected: PASS.

- [ ] **Step 5: Write the failing admin save-registration test**

```ts
it("includes rentalGuide in the all-save order", () => {
  expect(adminSaveSectionOrder).toContain("rentalGuide");
});
```

- [ ] **Step 6: Implement editable guide manager**

Create rows for capacity, available hours, equipment, location, policy, and price. Each row has content and a `공개` checkbox; price initializes unchecked. Register a dirty `rentalGuide` save callback that validates and performs one PUT request. Add a section-level save button, then place the manager in the dashboard after the booking list.

- [ ] **Step 7: Run focused UI tests**

Run: `npm test -- --run tests/public-rental-guide.test.ts tests/admin-rental-guide-ui.test.ts tests/admin-save-registry.test.ts`

Expected: PASS.

### Task 3: Filter bookings and export the current list to CSV

**Files:**
- Create: `src/features/admin/booking-export.ts`
- Modify: `src/worker/routes/admin-space.ts`
- Modify: `src/features/admin/AdminRentalDashboard.tsx`
- Modify: `src/features/admin/RentalBookingList.tsx`
- Modify: `src/styles.css`
- Test: `tests/admin-space.test.ts`
- Test: `tests/booking-export.test.ts`
- Test: `tests/admin-booking-list-ui.test.ts`

**Interfaces:**
- `listBookings()` accepts `status`, `from`, and `to` search parameters.
- `buildBookingsCsv(bookings: AdminBooking[]): string` returns UTF-8 BOM CSV with operational booking columns.
- `RentalBookingList` receives `filters`, `onChangeFilters`, and `onExport` alongside existing action props.

- [ ] **Step 1: Write the failing date-range API test**

```ts
it("lists bookings within the selected inclusive date range", async () => {
  const response = await handleApiRequest(new Request(
    "https://example.test/api/admin/space/bookings?status=pending&from=2026-08-01&to=2026-08-31",
    { headers: { Cookie: "ap_space_admin=opaque" } },
  ), { ...env, DB: dbWith({ session: true }) });
  expect(response?.status).toBe(200);
  expect(lastQuery).toContain("booking_date >= ? AND booking_date <= ?");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/admin-space.test.ts`

Expected: FAIL because `from` and `to` are not validated or included in the query.

- [ ] **Step 3: Implement API filters**

Validate `from` and `to` as ISO dates, reject a range where `from > to`, then add `booking_date >= ?` and `booking_date <= ?` conditions. Keep status filtering and ordering unchanged.

- [ ] **Step 4: Run API test to verify it passes**

Run: `npm test -- --run tests/admin-space.test.ts`

Expected: PASS.

- [ ] **Step 5: Write the failing CSV test**

```ts
it("escapes commas and newlines and prepends a UTF-8 BOM", () => {
  const csv = buildBookingsCsv([{ ...booking, purpose: "워크숍, 촬영", request_message: "첫 줄\n둘째 줄" }]);
  expect(csv.startsWith("\uFEFF신청일시,이용일")).toBe(true);
  expect(csv).toContain('"워크숍, 촬영"');
  expect(csv).toContain('"첫 줄\n둘째 줄"');
});
```

- [ ] **Step 6: Implement CSV builder and list controls**

Use CSV columns `신청일시, 이용일, 시간대, 상태, 신청자, 연락처, 이메일, 예상 인원, 대관 목적, 요청 사항, 관리자 메모, 반려 사유`. Add status select, start/end date inputs, `적용`, `초기화`, and `CSV 다운로드`. Disable/export with an inline notice when no current results exist. Trigger download with a Blob and `URL.createObjectURL`.

- [ ] **Step 7: Run focused export and UI tests**

Run: `npm test -- --run tests/admin-space.test.ts tests/booking-export.test.ts tests/admin-booking-list-ui.test.ts`

Expected: PASS.

### Task 4: Verify, deploy, and check the production flow

**Files:**
- Modify: `docs/superpowers/plans/2026-07-28-rental-guide-and-admin-operations.md` (check completed tasks)

- [ ] **Step 1: Run the complete test suite**

Run: `npm test -- --run`

Expected: all test files pass.

- [ ] **Step 2: Run the production build**

Run: `npm run build`

Expected: Vite build exits with status 0.

- [ ] **Step 3: Deploy with existing Cloudflare secrets retained**

Run: `npm exec -- wrangler deploy --keep-vars`

Expected: deployment reports a Worker version and both `apyoga.co.kr` routes.

- [ ] **Step 4: Verify public and authenticated API responses**

Run: `curl -sS https://apyoga.co.kr/api/space/guide`

Expected: JSON excludes non-public pricing.

Then sign in at `/admin`, save a public guide field, apply a booking filter, and download the filtered CSV.
