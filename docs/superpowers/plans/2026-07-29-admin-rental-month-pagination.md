# 관리자 대관 월별 탐색 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 관리자 대관 신청을 선택 월별로 조회하고 상태 우선으로 정렬해 한 페이지에 3건씩 처리할 수 있는 행동 중심 카드 UI를 만든다.

**Architecture:** 월 범위 계산, 운영 정렬, 3건 페이지 계산은 순수 함수 모듈로 분리한다. `AdminRentalDashboard`는 선택 월과 상태 필터로 기존 API를 조회하고 전체 월 결과를 CSV로 전달하며, `RentalBookingList`는 월 탐색·카드·상세·페이지 UI 상태만 관리한다.

**Tech Stack:** React 19, TypeScript, Vitest, CSS, Cloudflare Workers 기존 관리자 API

## Global Constraints

- 기존 아이보리·차콜·세이지·선플라워 디자인 토큰과 헤어라인 표현을 유지한다.
- 한 화면에 선택 월 한 개와 신청 카드 최대 3건만 표시한다.
- 좌우 월 버튼과 월 내부 페이지 버튼을 서로 다른 위치와 문구로 구분한다.
- 기존 API와 D1 스키마를 변경하지 않는다.
- 상태 필터와 CSV는 선택 월 전체 결과에 적용한다.
- 신규 동작은 테스트 실패를 확인한 뒤 최소 구현한다.

---

### Task 1: 월 범위·정렬·페이지 순수 함수

**Files:**
- Create: `src/features/admin/rental-booking-view.ts`
- Test: `tests/admin-booking-view.test.ts`

**Interfaces:**
- Produces: `monthKey(date: Date): string`
- Produces: `shiftMonth(month: string, offset: number): string`
- Produces: `monthDateRange(month: string): { from: string; to: string }`
- Produces: `sortBookingsForReview(bookings: AdminBooking[]): AdminBooking[]`
- Produces: `paginateBookings(bookings: AdminBooking[], page: number, pageSize?: number): { items: AdminBooking[]; page: number; pageCount: number }`

- [ ] **Step 1: 월 이동과 월 범위 실패 테스트 작성**

```ts
expect(shiftMonth("2026-12", 1)).toBe("2027-01");
expect(shiftMonth("2026-01", -1)).toBe("2025-12");
expect(monthDateRange("2026-02")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
```

- [ ] **Step 2: 실패 확인**

Run: `npm test -- --run tests/admin-booking-view.test.ts`

Expected: FAIL because `rental-booking-view.ts` does not exist.

- [ ] **Step 3: 월 유틸리티 최소 구현**

```ts
export function shiftMonth(month: string, offset: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, monthNumber - 1 + offset, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}
```

- [ ] **Step 4: 정렬과 3건 페이지 실패 테스트 작성**

```ts
expect(sortBookingsForReview([completed, pending, approved]).map((item) => item.status))
  .toEqual(["pending", "approved", "completed"]);
expect(paginateBookings(fourBookings, 2)).toMatchObject({ page: 2, pageCount: 2, items: [fourBookings[3]] });
expect(paginateBookings(fourBookings.slice(0, 2), 9)).toMatchObject({ page: 1, pageCount: 1 });
```

- [ ] **Step 5: 실패 확인 후 정렬·페이지 최소 구현**

Run: `npm test -- --run tests/admin-booking-view.test.ts`

Expected: FAIL on missing sort and pagination behavior, then PASS after implementation.

- [ ] **Step 6: 커밋**

```bash
git add src/features/admin/rental-booking-view.ts tests/admin-booking-view.test.ts
git commit -m "2026-07-29 관리자 대관 월별 탐색 로직"
```

### Task 2: 월별 3건 행동 카드 UI

**Files:**
- Modify: `src/features/admin/RentalBookingList.tsx`
- Modify: `tests/admin-booking-list-ui.test.ts`
- Modify: `src/styles/admin.css`

**Interfaces:**
- Consumes: Task 1의 `shiftMonth`, `paginateBookings`, `sortBookingsForReview`
- Changes props: `filters`는 `{ status }`, `selectedMonth`, `onChangeMonth`를 별도 전달
- Preserves: `onAction`, `onSaveDetail`, `onExport`

- [ ] **Step 1: UI 계약 실패 테스트 작성**

```ts
expect(source).toContain('aria-label="이전 달"');
expect(source).toContain('aria-label="다음 달"');
expect(source).toContain("이전 3건");
expect(source).toContain("다음 3건");
expect(source).toContain("확인 필요");
expect(source).not.toContain("시작일");
expect(source).not.toContain("종료일");
```

- [ ] **Step 2: 실패 확인**

Run: `npm test -- --run tests/admin-booking-list-ui.test.ts`

Expected: FAIL because the current table still has date range inputs and no month/page navigation.

- [ ] **Step 3: 컴포넌트를 행동 카드 구조로 변경**

```tsx
<button type="button" aria-label="이전 달" onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}>←</button>
<h3 aria-live="polite">{formatAdminMonth(selectedMonth)}</h3>
<button type="button" aria-label="다음 달" onClick={() => onChangeMonth(shiftMonth(selectedMonth, 1))}>→</button>
```

카드는 일정, 신청 정보, 운영 판단의 세 영역으로 렌더링하고 상태별 기존 행동 규칙을 그대로 사용한다.

- [ ] **Step 4: 월 및 필터 변경 시 페이지 초기화**

```ts
useEffect(() => {
  setPage(1);
  setExpandedId(undefined);
}, [selectedMonth, filters.status]);
```

- [ ] **Step 5: 관리자 스타일을 목업 B안에 맞게 변경**

`.admin-booking-card`, `.admin-booking-month-nav`, `.admin-booking-pagination`, `.admin-booking-card__decision`을 추가하고 기존 `.admin-booking-row` 표 스타일을 제거한다. 760px 이하에서는 카드 내부를 세로로 쌓고 행동 버튼 터치 영역을 44px 이상으로 설정한다.

- [ ] **Step 6: 집중 테스트 통과 확인**

Run: `npm test -- --run tests/admin-booking-list-ui.test.ts tests/admin-booking-view.test.ts`

Expected: PASS.

- [ ] **Step 7: 커밋**

```bash
git add src/features/admin/RentalBookingList.tsx src/styles/admin.css tests/admin-booking-list-ui.test.ts
git commit -m "2026-07-29 관리자 대관 신청 카드 UI"
```

### Task 3: 월 범위 조회와 CSV 연결

**Files:**
- Modify: `src/features/admin/AdminRentalDashboard.tsx`
- Modify: `tests/admin-ui-contract.test.ts`
- Modify: `tests/booking-export.test.ts`

**Interfaces:**
- Consumes: Task 1의 `monthKey`, `monthDateRange`
- Query: `/api/admin/space/bookings?from=YYYY-MM-DD&to=YYYY-MM-DD&status=...`
- CSV: 현재 API 응답의 전체 `bookings` 배열

- [ ] **Step 1: 월 범위 API 계약 실패 테스트 작성**

```ts
expect(source).toContain("monthDateRange(selectedBookingMonth)");
expect(source).toContain("from: bookingRange.from");
expect(source).toContain("to: bookingRange.to");
expect(source).not.toContain("from: string; to: string");
```

- [ ] **Step 2: 실패 확인**

Run: `npm test -- --run tests/admin-ui-contract.test.ts tests/booking-export.test.ts`

Expected: FAIL because the dashboard still uses manually entered `from` and `to`.

- [ ] **Step 3: 선택 월 상태와 조회 파라미터 연결**

```ts
const [selectedBookingMonth, setSelectedBookingMonth] = useState(() => monthKey(new Date()));
const bookingRange = monthDateRange(selectedBookingMonth);
const params = new URLSearchParams({
  from: bookingRange.from,
  to: bookingRange.to,
  ...(bookingFilters.status ? { status: bookingFilters.status } : {}),
});
```

- [ ] **Step 4: 목록 props와 CSV 파일명 연결**

```tsx
<RentalBookingList
  selectedMonth={selectedBookingMonth}
  onChangeMonth={setSelectedBookingMonth}
  ...
/>
```

CSV 파일명은 `ap-yoga-rental-bookings-YYYY-MM.csv`로 지정하고 현재 월 응답 전체를 내보낸다.

- [ ] **Step 5: 집중 테스트 통과 확인**

Run: `npm test -- --run tests/admin-ui-contract.test.ts tests/booking-export.test.ts tests/admin-booking-list-ui.test.ts tests/admin-booking-view.test.ts`

Expected: PASS.

- [ ] **Step 6: 커밋**

```bash
git add src/features/admin/AdminRentalDashboard.tsx tests/admin-ui-contract.test.ts tests/booking-export.test.ts
git commit -m "2026-07-29 관리자 대관 월별 조회 연결"
```

### Task 4: 전체 검증과 운영 배포

**Files:**
- Verify only

**Interfaces:**
- Produces: 테스트·빌드·운영 HTTP 검증 결과

- [ ] **Step 1: 전체 테스트와 빌드**

Run: `npm test -- --run && npm run build && git diff --check`

Expected: 0 failed tests, build exit code 0, no whitespace errors.

- [ ] **Step 2: 로컬 관리자 시각 확인**

`http://127.0.0.1:5173/admin`에서 데스크톱과 모바일 폭을 확인한다. 월 이동, 3건 페이지, 상세 열기, 상태별 행동 버튼이 목업과 일치해야 한다.

- [ ] **Step 3: main 병합 및 원격 푸시**

```bash
git checkout main
git pull --ff-only origin main
git merge --no-ff codex/admin-rental-month-pagination
npm test -- --run
git push origin main
```

- [ ] **Step 4: Cloudflare 배포**

```bash
npm run deploy
```

- [ ] **Step 5: 운영 확인**

`https://apyoga.co.kr/`, `https://apyoga.co.kr/admin`, 배포 CSS 자산이 모두 HTTP 200이어야 한다.
