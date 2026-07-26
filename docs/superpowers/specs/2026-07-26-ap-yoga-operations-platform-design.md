# 대체됨: A.P YOGA 통합 운영 플랫폼 설계

> 이 문서는 처음부터 통합 운영 플랫폼 기반을 만드는 방향을 다뤘다. 2026-07-26부터는 `2026-07-26-free-space-mvp-and-class-integration-design.md`의 무료 대관 MVP와 단계적 API 통합 설계가 이를 대체한다.

기준일: 2026-07-26

## 제품 목적

`apyoga_space`는 A.P YOGA의 공개 홈페이지이자 장기적으로 완전한 요가원 운영 시스템을 제공하는 단일 플랫폼이다. 지금은 랜딩 페이지와 공간 대관 MVP만 출시한다. 이후 같은 도메인·Worker·D1 안에 회원 수련 예약, 수강권, 강사 운영, 관리자 CRM을 순서대로 추가한다.

기존 `APyoga_app`은 과거 예약·CRM 시스템의 아카이브다. 새 플랫폼은 기존 코드, D1, 인증 세션, API, Secret을 재사용하거나 연결하지 않는다.

## 제품 정보 구조

| 경로 | 현재 역할 | 향후 역할 |
|---|---|---|
| `/` | 브랜드, 공간, 이용 안내, 대관 진입 | 요가원 소개, 시간표·수강권 안내 |
| `/space` | 공간 대관 캘린더와 신청 | 대관 이력·운영 리포트 |
| `/admin` | 대관 신청, 승인·거절, 차단 일정, 시간대 관리 | 회원·수련·수강권·강사·매출·감사 로그 통합 운영 |
| `/practice` | 제공하지 않음 | 공개 시간표와 수련 예약 |
| `/member` | 제공하지 않음 | 회원 계정, 수강권, 예약, 수련 기록 |
| `/teacher` | 제공하지 않음 | 강사 수업·예약자·수련 메모 |

## 기술 경계

- 새 서비스: `ap-yoga-space` Cloudflare Worker, 새 `ap-yoga-space` D1, 새 Worker Secret
- Frontend: React, TypeScript, Tailwind CSS
- Worker: 정적 자산을 제공하고 `/api/*`만 서버 코드가 처리한다.
- Email: Resend API로 관리자 알림과 신청자 안내를 보낸다.
- Abuse protection: Turnstile, honeypot, 입력 검증, Cloudflare rate limit

`apyoga.co.kr`과 `www.apyoga.co.kr`만 검증 뒤 새 Worker로 이전한다. `api.apyoga.co.kr`, 기존 `ap-yoga-reservation-crm` Pages, 기존 D1과 Secret은 삭제·수정하지 않는다.

## 공통 플랫폼 기반

공통 기반은 지금부터 도메인 모델을 분리해 둔다. 1단계에서 실제로 사용하는 테이블만 만든다.

- `users`, `roles`, `sessions`: 미래 회원·강사·관리자 권한을 위한 공통 인증 기반. 1단계는 단일 관리자 세션만 사용한다.
- `email_deliveries`, `audit_logs`: 모든 향후 도메인이 재사용할 이메일 전달 기록과 운영 변경 이력. 1단계는 대관 관련 이벤트만 기록한다.
- 공통 ID는 UUID, 생성·수정 시각은 UTC ISO-8601 문자열, DB 쿼리는 parameter binding을 사용한다.

대관과 수련 예약은 공통 `bookings` 테이블에 합치지 않는다. 대관은 외부 신청자·공간·시간대 규칙을 갖고, 수련은 회원·수강권·수업 정원·대기 규칙을 갖기 때문이다.

## 1단계: 랜딩 페이지와 공간 대관 MVP

### 공개 랜딩

한 페이지에 Hero, 공간 소개, 사진 갤러리, 수용 인원·시설·대관 용도, 이용 안내, 문의 정보와 대관 예약 섹션을 둔다. 예약 버튼은 같은 페이지의 예약 섹션으로 이동한다. 모바일과 데스크톱을 지원하며, 갤러리는 자동 재생 없이 키보드로 확대·닫을 수 있다.

확인된 공개 연락처는 `apyoga.app@gmail.com`뿐이다. 주소, 전화번호, SNS URL은 실제 정보가 제공될 때까지 임의로 만들지 않는다.

### 공간 대관 데이터

1단계에서 다음 테이블만 만든다.

- `space_time_slots`: ID, 라벨, 시작·종료 시각, 활성 여부, 표시 순서. 기본값은 오전 09:00–12:00, 오후 13:00–16:00, 저녁 17:00–20:00다.
- `space_bookings`: 신청자 이름·연락처·이메일, 날짜·시간대, 인원·목적·요청사항, `pending|approved|rejected|cancelled|completed` 상태, 관리자 메모·거절 사유, 생성·수정 시각.
- `space_blocked_slots`: 날짜 전체 또는 특정 시간대 차단과 사유.
- `admin_sessions`: 단일 관리자의 만료형 HttpOnly 세션.
- `email_deliveries`: 예약 이벤트별 수신자·전달 상태·실패 사유·시각.
- `audit_logs`: 관리자 상태 변경, 차단·시간대 변경을 기록한다.

`space_bookings`에는 `pending`과 `approved`만 대상으로 `booking_date + time_slot_id` partial unique index를 둔다. 이 제약과 D1 parameter binding으로 동시 신청도 중복 저장되지 않게 한다.

### 공개 대관 흐름

1. 사용자는 미래 날짜와 예약 가능한 고정 시간대 하나를 선택한다.
2. 이름, 연락처, 이메일, 예상 인원, 이용 목적, 요청사항, 개인정보·이용 규정 동의를 입력한다.
3. Turnstile, honeypot, 서버 입력 검증을 통과해야 한다.
4. Worker는 활성 예약과 차단 일정을 재확인하고 D1에 `pending`으로 저장한다.
5. 저장 뒤 관리자 `apyoga.app@gmail.com`에 새 신청 알림을 보내고, 신청자에게 접수 안내를 보낸다.
6. 이메일 실패는 예약 저장을 되돌리지 않으며 `email_deliveries`에 실패 상태를 남긴다.

과거 날짜, 날짜 전체 차단, 시간대 차단, 활성 예약은 사용자가 선택할 수 없다. 예약 가능 여부는 색상만이 아니라 명확한 텍스트도 함께 표시한다.

### 관리자 대관 운영

`/admin`은 `ADMIN_EMAIL`과 `ADMIN_PASSWORD_HASH` Secret으로 로그인한다. 성공하면 `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/admin` 쿠키 기반 세션을 만든다.

관리자는 대기·승인·거절·취소·완료별 목록, 예약 상세, 관리자 메모, 거절 사유, 월간 예약 현황을 관리한다. 날짜 전체 또는 특정 시간대를 차단·해제하고, 기본 시간대의 라벨·시간·활성·순서를 수정할 수 있다. 상태 변경은 신청자 이메일과 감사 로그를 만든다.

### 1단계 API

공개 API:

- `GET /api/space/availability?year=YYYY&month=MM`
- `GET /api/space/availability/:date`
- `POST /api/space/bookings`

관리자 API:

- `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/session`
- `GET /api/admin/space/bookings`, `GET /api/admin/space/bookings/:id`
- `PATCH /api/admin/space/bookings/:id`
- `POST /api/admin/space/bookings/:id/approve|reject|cancel|complete`
- `GET|POST|DELETE /api/admin/space/blocked-slots`
- `GET /api/admin/space/time-slots`, `PATCH /api/admin/space/time-slots/:id`

모든 관리자 API는 유효한 세션이 필요하다. 오류는 개인정보를 포함하지 않는 JSON으로 반환한다.

## 향후 2단계: 요가 수련 예약

2단계에서는 `classes`, `class_sessions`, `class_bookings`, `waitlist_entries`, `practice_records`를 추가한다. 수련 예약은 회원 계정과 유효 수강권을 확인하고, 정원·대기·취소 시간 정책을 적용한다. 공간 대관 테이블이나 대관 일정 규칙을 재사용하지 않는다.

관리자 대시보드는 대관과 수련을 별도 패널로 보여 주며, 공통 알림·감사 로그·권한 기반만 공유한다.

## 향후 3단계: 완전한 운영 CRM

3단계에서는 `membership_plans`, `memberships`, `teachers`, `member_notes`, 결제·매출 집계, 운영 리포트와 역할 기반 화면을 추가한다. 회원은 자신의 예약·수강권·수련 기록을, 강사는 담당 수업과 회원 메모를, 관리자는 전체 운영 데이터를 확인한다.

## 보안·개인정보·운영

예약자 개인정보와 이메일 전달 기록은 1년 보관한 뒤 매일 실행되는 cron에서 삭제한다. `RESEND_API_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`, `TURNSTILE_SECRET_KEY`는 Cloudflare Secret으로만 등록한다. 채팅에 노출된 이전 Resend 키는 재발급한 값으로 교체한다.

새 Worker를 `workers.dev` 미리보기에서 빌드, 마이그레이션, 예약, 관리자 승인, 이메일, 접근성 흐름까지 검증한 뒤 공개 도메인을 전환한다. 문제 발생 시 기존 Pages 프로젝트 연결로 되돌릴 수 있도록 전환 전 상태를 기록한다.

## 완료 기준: 1단계

- 새 홈페이지와 공간 대관 기능은 기존 `APyoga_app`과 다른 Git 저장소, Worker, D1, Secret을 사용한다.
- 사용자는 예약 가능한 공간 시간대만 신청할 수 있고, 중복 활성 예약은 DB 수준에서 차단된다.
- 대관 신청은 D1에 저장되며 관리자와 신청자에게 이메일을 시도하고 결과를 기록한다.
- 관리자는 `/admin`에서 승인·거절·취소·완료, 차단 일정, 시간대를 관리한다.
- 요가 수련·회원·수강권·강사 CRM은 이번 출시에서 동작하지 않지만, 해당 도메인을 위한 경로·테이블·권한 경계를 침범하지 않는다.
