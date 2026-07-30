# A.P YOGA 관리자 메뉴형 화면 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 관리자 기능을 5개 메뉴로 분리해 선택한 운영 화면만 표시하면서 입력 상태와 기존 디자인을 유지한다.

**Architecture:** 메뉴 정의와 해시 변환은 순수 함수가 포함된 `AdminNavigation` 컴포넌트로 분리한다. `AdminRentalDashboard`는 기존 데이터 및 저장 로직을 그대로 유지하고 각 기능을 `AdminPanel`에 배치한다. 패널은 마운트 상태를 유지하되 비활성 패널에 `hidden`을 적용해 작성 중인 값을 보존한다.

**Tech Stack:** React 19, TypeScript, CSS, Vitest, Vite

## Global Constraints

- 메뉴는 홈, 대관 신청, 대관 일정, 수업 관리, 설정·기록의 5개로 고정한다.
- 기존 아이보리, 차콜, 세이지 색상과 각진 선 중심 디자인을 유지한다.
- 새로운 API, D1 마이그레이션, 외부 UI 라이브러리를 추가하지 않는다.
- 기존 전체 저장, 개별 저장, 이탈 경고 동작을 유지한다.
- 데스크톱은 좌측 고정 메뉴, 모바일은 가로 스크롤 메뉴를 사용한다.
- 비활성 패널은 언마운트하지 않고 `hidden` 처리한다.

---

### Task 1: 관리자 메뉴 상태 모델과 내비게이션

**Files:**
- Create: `src/features/admin/AdminNavigation.tsx`
- Create: `tests/admin-navigation.test.ts`

**Interfaces:**
- Produces: `AdminView`, `adminViews`, `adminViewFromHash(hash: string): AdminView`, `adminViewHash(view: AdminView): string`
- Produces: `AdminNavigation({ activeView, onChange })`
- Produces: `AdminPanel({ view, activeView, children })`

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, expect, it } from "vitest";
import {
  adminViewFromHash,
  adminViewHash,
  adminViews,
} from "../src/features/admin/AdminNavigation";

describe("admin menu navigation", () => {
  it("defines the five approved operation views", () => {
    expect(adminViews.map((item) => [item.id, item.label])).toEqual([
      ["overview", "홈"],
      ["bookings", "대관 신청"],
      ["rental-calendar", "대관 일정"],
      ["classes", "수업 관리"],
      ["settings", "설정·기록"],
    ]);
  });

  it("reads supported URL hashes and falls back to overview", () => {
    expect(adminViewFromHash("#bookings")).toBe("bookings");
    expect(adminViewFromHash("#rental-calendar")).toBe("rental-calendar");
    expect(adminViewFromHash("#unknown")).toBe("overview");
    expect(adminViewFromHash("")).toBe("overview");
  });

  it("creates stable hashes for menu links", () => {
    expect(adminViewHash("overview")).toBe("#overview");
    expect(adminViewHash("settings")).toBe("#settings");
  });
});
```

- [ ] **Step 2: Run the focused test and verify RED**

Run: `npm test -- --run tests/admin-navigation.test.ts`

Expected: FAIL because `src/features/admin/AdminNavigation.tsx` does not exist.

- [ ] **Step 3: Implement the menu model and components**

Create `src/features/admin/AdminNavigation.tsx` with:

```tsx
import type { ReactNode } from "react";

export type AdminView = "overview" | "bookings" | "rental-calendar" | "classes" | "settings";

export const adminViews: Array<{ id: AdminView; label: string; description: string }> = [
  { id: "overview", label: "홈", description: "운영 요약과 방문 행동" },
  { id: "bookings", label: "대관 신청", description: "신청 확인과 승인" },
  { id: "rental-calendar", label: "대관 일정", description: "캘린더와 시간대" },
  { id: "classes", label: "수업 관리", description: "시간표와 수업 소개" },
  { id: "settings", label: "설정·기록", description: "예약 연결과 변경 이력" },
];

const adminViewIds = new Set<AdminView>(adminViews.map((item) => item.id));

export function adminViewFromHash(hash: string): AdminView {
  const value = hash.replace(/^#/, "") as AdminView;
  return adminViewIds.has(value) ? value : "overview";
}

export function adminViewHash(view: AdminView): string {
  return `#${view}`;
}

export function AdminNavigation({ activeView, onChange }: {
  activeView: AdminView;
  onChange: (view: AdminView) => void;
}) {
  return <nav className="admin-navigation" aria-label="관리자 메뉴">
    {adminViews.map((item) => (
      <a
        key={item.id}
        href={adminViewHash(item.id)}
        aria-current={activeView === item.id ? "page" : undefined}
        onClick={(event) => {
          event.preventDefault();
          onChange(item.id);
        }}
      >
        <strong>{item.label}</strong>
        <span>{item.description}</span>
      </a>
    ))}
  </nav>;
}

export function AdminPanel({ view, activeView, children }: {
  view: AdminView;
  activeView: AdminView;
  children: ReactNode;
}) {
  return <section
    className="admin-panel"
    data-admin-view={view}
    hidden={view !== activeView}
  >{children}</section>;
}
```

- [ ] **Step 4: Run the focused test and verify GREEN**

Run: `npm test -- --run tests/admin-navigation.test.ts`

Expected: 3 tests PASS.

- [ ] **Step 5: Commit the navigation model**

```bash
git add src/features/admin/AdminNavigation.tsx tests/admin-navigation.test.ts
git commit -m "2026-07-30 관리자 메뉴 상태와 내비게이션 추가"
```

### Task 2: 기존 관리자 섹션을 5개 패널에 배치

**Files:**
- Modify: `src/features/admin/AdminRentalDashboard.tsx`
- Modify: `tests/admin-ui-contract.test.ts`

**Interfaces:**
- Consumes: `AdminNavigation`, `AdminPanel`, `AdminView`, `adminViewFromHash`, `adminViewHash`
- Preserves: existing request, reload, save, logout, and unsaved-change behavior

- [ ] **Step 1: Add a failing dashboard contract test**

Append to `tests/admin-ui-contract.test.ts`:

```ts
it("groups the admin dashboard into five persistent menu panels", () => {
  const source = readFileSync("src/features/admin/AdminRentalDashboard.tsx", "utf8");

  expect(source).toContain("<AdminNavigation activeView={activeView}");
  expect(source).toContain('<AdminPanel view="overview"');
  expect(source).toContain('<AdminPanel view="bookings"');
  expect(source).toContain('<AdminPanel view="rental-calendar"');
  expect(source).toContain('<AdminPanel view="classes"');
  expect(source).toContain('<AdminPanel view="settings"');
  expect(source).toContain("<AdminInsights />");
  expect(source).toContain("<RentalBookingList");
  expect(source).toContain("<RentalCalendar");
  expect(source).toContain("<ScheduleImageImport");
  expect(source).toContain("<ClassContentManager");
  expect(source).toContain("<ReservationSettingsManager");
  expect(source).toContain("<RentalGuideManager");
  expect(source).toContain("<AdminAuditHistory />");
});
```

- [ ] **Step 2: Run the dashboard test and verify RED**

Run: `npm test -- --run tests/admin-ui-contract.test.ts`

Expected: FAIL because `AdminNavigation` and `AdminPanel` are not used by the dashboard.

- [ ] **Step 3: Add hash-backed active menu state**

In `src/features/admin/AdminRentalDashboard.tsx`:

```tsx
import {
  AdminNavigation,
  AdminPanel,
  adminViewFromHash,
  adminViewHash,
  type AdminView,
} from "./AdminNavigation";
```

Inside `AdminRentalDashboard`:

```tsx
const [activeView, setActiveView] = useState<AdminView>(() =>
  adminViewFromHash(window.location.hash),
);

useEffect(() => {
  const syncHash = () => setActiveView(adminViewFromHash(window.location.hash));
  window.addEventListener("hashchange", syncHash);
  return () => window.removeEventListener("hashchange", syncHash);
}, []);

const changeAdminView = useCallback((view: AdminView) => {
  setActiveView(view);
  window.history.replaceState(null, "", adminViewHash(view));
  window.scrollTo({ top: 0, behavior: "smooth" });
}, []);
```

- [ ] **Step 4: Group the existing dashboard sections**

Replace the current single flow after the header with:

```tsx
<div className="admin-dashboard__workspace">
  <AdminNavigation activeView={activeView} onChange={changeAdminView} />
  <div className="admin-dashboard__content">
    {error && <p className="admin-error" role="alert">{error}<button type="button" onClick={() => setError(undefined)}>닫기</button></p>}
    {saveNotice && <p className="admin-save-notice" role="status">{saveNotice}</p>}

    <AdminPanel view="overview" activeView={activeView}>
      <div className="admin-dashboard__intro">
        <p className="rental-eyebrow">OPERATIONS</p>
        <h1>공간 대관<br />운영</h1>
        <p>무료 MVP 운영 화면입니다. 수업 예약 시스템은 연결하지 않습니다.</p>
      </div>
      <section className="admin-summary" aria-label="대관 요약">
        <div><span>대기 신청</span><strong>{summary.pending}</strong></div>
        <div><span>오늘 대관</span><strong>{summary.today}</strong></div>
        <div><span>이번 달 운영</span><strong>{summary.month}</strong></div>
      </section>
      <AdminInsights />
    </AdminPanel>

    {shouldShowAdminDashboardLoading(loading, hasLoaded)
      ? <p className="admin-loading">운영 데이터를 불러오고 있습니다.</p>
      : <>
        <AdminPanel view="bookings" activeView={activeView}>
          <RentalBookingList
            bookings={bookings}
            selectedMonth={selectedBookingMonth}
            workingId={workingId}
            onAction={(bookingId, actionName, detail) => void action(bookingId, actionName, detail)}
            onSaveDetail={(bookingId, detail) => void saveBookingDetail(bookingId, detail)}
            filters={bookingFilters}
            onApplyFilters={setBookingFilters}
            onChangeMonth={setSelectedBookingMonth}
            onExport={downloadBookings}
          />
        </AdminPanel>
        <AdminPanel view="rental-calendar" activeView={activeView}>
          <RentalCalendar
            bookings={calendarBookings}
            blocks={blocks}
            slots={slots}
            onBlock={addBlock}
            onDeleteBlock={deleteBlock}
            onSaveSlot={saveSlot}
            onRefresh={refreshAdminData}
            onRegisterSave={registerSave}
          />
        </AdminPanel>
        <AdminPanel view="classes" activeView={activeView}>
          <ScheduleImageImport onAnalyze={analyzeScheduleImage} onApply={applyImportedSchedule} />
          <ClassContentManager
            schedule={schedule}
            definitions={definitions}
            onAddSchedule={addSchedule}
            onSaveSchedule={updateSchedule}
            onDeleteSchedule={removeSchedule}
            onAddDefinition={addDefinition}
            onSaveDefinition={updateDefinition}
            onDeleteDefinition={removeDefinition}
            onRefresh={refreshAdminData}
            onRegisterSave={registerSave}
          />
        </AdminPanel>
        <AdminPanel view="settings" activeView={activeView}>
          <ReservationSettingsManager
            settings={reservationSettings}
            onSave={saveReservationSettings}
            onRegisterSave={registerSave}
          />
          <RentalGuideManager
            guide={guide}
            onSave={saveGuide}
            onRegisterSave={registerSave}
          />
          <AdminAuditHistory />
        </AdminPanel>
      </>}
  </div>
</div>
```

- [ ] **Step 5: Run dashboard and existing admin tests**

Run:

```bash
npm test -- --run tests/admin-ui-contract.test.ts tests/admin-save-registry.test.ts tests/admin-class-ui.test.ts tests/admin-booking-list-ui.test.ts
```

Expected: all tests PASS.

- [ ] **Step 6: Commit panel integration**

```bash
git add src/features/admin/AdminRentalDashboard.tsx tests/admin-ui-contract.test.ts
git commit -m "2026-07-30 관리자 기능을 메뉴별 패널로 분리"
```

### Task 3: Existing-design responsive menu styling

**Files:**
- Modify: `src/styles/admin.css`
- Modify: `tests/admin-navigation.test.ts`

**Interfaces:**
- Consumes: `.admin-dashboard__workspace`, `.admin-dashboard__content`, `.admin-navigation`, `.admin-panel`
- Keeps: current color variables and existing section styles

- [ ] **Step 1: Add failing CSS contract assertions**

Append to `tests/admin-navigation.test.ts`:

```ts
import { readFileSync } from "node:fs";

it("styles a desktop rail and a mobile horizontal menu", () => {
  const css = readFileSync("src/styles/admin.css", "utf8");

  expect(css).toContain(".admin-dashboard__workspace");
  expect(css).toContain("grid-template-columns: minmax(13rem, 16rem) minmax(0, 1fr)");
  expect(css).toContain(".admin-navigation");
  expect(css).toContain("position: sticky");
  expect(css).toContain('.admin-navigation a[aria-current="page"]');
  expect(css).toContain("overflow-x: auto");
});
```

- [ ] **Step 2: Run the CSS contract test and verify RED**

Run: `npm test -- --run tests/admin-navigation.test.ts`

Expected: FAIL because the new layout selectors are absent.

- [ ] **Step 3: Add desktop menu styles**

Add to `src/styles/admin.css`:

```css
.admin-dashboard__workspace {
  display: grid;
  grid-template-columns: minmax(13rem, 16rem) minmax(0, 1fr);
  min-height: calc(100svh - 4rem);
}
.admin-dashboard__content { min-width: 0; border-left: 1px solid #171717; }
.admin-navigation {
  position: sticky;
  top: 0;
  display: grid;
  align-content: start;
  height: 100svh;
  background: #f3f2ee;
}
.admin-navigation a {
  display: grid;
  gap: .35rem;
  border-bottom: 1px solid #171717;
  padding: 1.15rem 1.25rem;
  color: inherit;
  text-decoration: none;
}
.admin-navigation a strong {
  font-family: var(--font-display);
  font-size: .76rem;
  font-weight: 500;
}
.admin-navigation a span { color: #667060; font-size: .56rem; line-height: 1.4; }
.admin-navigation a[aria-current="page"] { background: #7c8872; color: #faf9f6; }
.admin-navigation a[aria-current="page"] span { color: inherit; opacity: .78; }
.admin-panel[hidden] { display: none; }
```

- [ ] **Step 4: Add mobile horizontal navigation**

Inside the existing `@media (max-width: 760px)` block:

```css
.admin-dashboard__workspace { display: block; min-height: 0; }
.admin-dashboard__content { border-left: 0; }
.admin-navigation {
  position: sticky;
  z-index: 5;
  top: 0;
  display: flex;
  height: auto;
  overflow-x: auto;
  border-bottom: 1px solid #171717;
  background: #f3f2ee;
  scrollbar-width: none;
}
.admin-navigation::-webkit-scrollbar { display: none; }
.admin-navigation a {
  min-width: max-content;
  border-right: 1px solid #171717;
  border-bottom: 0;
  padding: .9rem 1rem;
}
.admin-navigation a span { display: none; }
```

- [ ] **Step 5: Verify navigation tests and full suite**

Run:

```bash
npm test -- --run tests/admin-navigation.test.ts
npm test -- --run
npm run build
```

Expected: navigation tests PASS, full suite PASS, build exits 0.

- [ ] **Step 6: Commit responsive styles**

```bash
git add src/styles/admin.css tests/admin-navigation.test.ts
git commit -m "2026-07-30 관리자 메뉴 반응형 디자인 적용"
```

### Task 4: Browser verification and deployment

**Files:**
- No source changes expected

**Interfaces:**
- Verifies: `/admin#overview`, `/admin#bookings`, `/admin#rental-calendar`, `/admin#classes`, `/admin#settings`

- [ ] **Step 1: Start the development server**

Run: `npm run dev -- --host 127.0.0.1`

Expected: Vite serves the project on an available local port.

- [ ] **Step 2: Verify desktop behavior**

Using the in-app browser:

- Log into `/admin`.
- Confirm the left menu contains all five items.
- Open each menu and confirm only its panel is visible.
- Edit a field, switch menus, return, and confirm the unsaved value remains.
- Reload `#classes` and confirm 수업 관리 opens.
- Confirm global save and logout remain available.

- [ ] **Step 3: Verify mobile behavior**

At a viewport no wider than 760px:

- Confirm the menu becomes a single horizontal row.
- Confirm it scrolls horizontally without wrapping.
- Confirm the current item remains visually distinct.
- Confirm the selected panel has no horizontal overflow.

- [ ] **Step 4: Run deployment checks**

Run:

```bash
npx wrangler deploy --dry-run
npx wrangler deploy
```

Expected: dry run exits 0 and production deployment returns a new Worker version ID.

- [ ] **Step 5: Verify production**

Open `https://apyoga.co.kr/admin#overview` and confirm the production login page loads. After login, repeat the five-menu smoke check.

- [ ] **Step 6: Push the branch**

```bash
git push -u origin codex/admin-menu-navigation
```

Expected: branch exists on GitHub with all implementation commits.
