# 관리자 수업 콘텐츠 관리 설계

## 목표

관리자가 `/admin`에서 메인 홈페이지의 `This Week` 일정과 `Classes` 수업 소개를 수정하면, 공개 랜딩과 스크롤 일정표에 즉시 반영한다. 이 기능은 수업 예약·결제·기존 예약 시스템과 연결하지 않는다.

## 데이터

신규 D1 테이블 두 개를 추가한다.

- `class_schedule_items`: `id`, `weekday`(0–6), `start_time`(선택), `title`, `display_order`, `is_active`, `updated_at`.
  - 한 요일에 여러 줄을 가질 수 있으며, 시간은 선택사항이다.
  - 공개 일정은 요일·순서대로 표시하고, 시간이 있으면 `HH:MM 수업명`, 없으면 수업명만 표시한다.
- `class_definitions`: `id`, `name`, `summary`, `display_order`, `is_active`, `updated_at`.
  - 공개 Classes 아코디언에 활성 항목만 순서대로 표시한다.

마이그레이션은 현재 정적 메인 문구를 초기 데이터로 넣는다. 공간 대관 테이블과 기존 `APyoga_app` 데이터에는 접근하지 않는다.

## API

- 공개: `GET /api/classes/content`
  - `week`: 월요일부터 일요일까지 7개 열, 각 열은 여러 일정 항목을 가질 수 있다.
  - `definitions`: 활성 수업 소개 목록.
- 관리자: 인증된 세션에서만 `GET`, `POST`, `PATCH`, `DELETE /api/admin/classes/schedule` 및 `/api/admin/classes/definitions`.
  - 서버는 요일 범위, 시간 형식, 이름·소개글 길이, 표시 순서를 검증한다.
  - 모든 변경은 `audit_logs`에 기록한다.

## 공개 화면

`ThisWeek`과 `ScrollScheduleOverlay`는 공통 공개 API를 읽는다. 데이터 로딩 중에는 현재 정적 문구를 안전한 초기 화면으로 유지하고, API 오류 시에도 페이지 레이아웃을 깨지 않는다. `ClassAccordion`도 같은 API의 수업 소개를 사용한다.

## 관리자 화면

기존 `/admin` 대시보드에 `수업 관리` 섹션을 추가한다.

- 요일별 일정: 요일 선택, 시간, 수업명, 순서, 공개 여부, 추가·저장·삭제.
- 수업 소개: 수업명, 소개글, 순서, 공개 여부, 추가·저장·삭제.
- 저장 또는 삭제 실패는 해당 편집 폼에 명확히 표시하며, 공개 데이터는 마지막 성공 저장본을 유지한다.

## 범위와 검증

수업 예약 버튼, 회원, 결제, 기존 API/DB 연동은 만들지 않는다. 새 마이그레이션, 공개·관리자 API 계약, 관리자 UI 계약, 기존 전체 테스트·빌드·Cloudflare D1 마이그레이션으로 검증한다.
