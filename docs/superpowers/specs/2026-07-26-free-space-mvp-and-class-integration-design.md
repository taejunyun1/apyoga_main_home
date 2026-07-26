# A.P YOGA 무료 공간 대관 MVP 및 수업 예약 통합 설계

기준일: 2026-07-26

## 제품 결정

A.P YOGA는 먼저 비용과 운영 부담이 작은 공간 대관 MVP를 공개한다. 수업 예약·회원·수강권·강사 CRM은 이번 출시에서 구현하지 않는다. 기존 `APyoga_app` 예약 서비스는 아카이브로 유지하고, 2단계에서 데이터베이스를 합치지 않은 채 API 어댑터로 먼저 연결한다.

새 서비스는 기존 코드, D1, Secret, `api.apyoga.co.kr`에 의존하지 않는다. `apyoga.co.kr`과 `www.apyoga.co.kr`은 검증을 마친 뒤 새 서비스로 연결한다.

## 1단계 기술 구조

- Frontend: React, TypeScript, Vite, Tailwind CSS
- Runtime: `ap-yoga-space` Cloudflare Worker with Static Assets
- API: 같은 출처의 `/api/*`
- Storage: 새 Cloudflare D1 `ap-yoga-space`
- Email: Resend
- Abuse protection: Turnstile, honeypot, 서버 입력 검증, Cloudflare rate-limit 규칙

1단계는 Cloudflare 무료 사용량 안에서 운영한다. Durable Object, 유료 큐, 자체 파일 업로드, 모바일 앱, 결제와 분석 SDK는 만들지 않는다. 예약 동시성은 대관의 날짜·고정 시간대 partial unique index로 처리한다.

## 1단계 랜딩 디자인

디자인 기준은 사용자가 제공한 A.P YOGA 디자인 명세와 레퍼런스 이미지를 따른다.

- 배경 `#faf9f6`, 표면 `#f3f2ee`, 본문 `#171717`, 세이지 `#7c8872`, 선플라워 `#ffd34e`
- 제목은 Suisse Int'l 또는 Helvetica Neue 계열, 한글과 본문은 Pretendard
- 직각 이미지·카드·버튼, 가는 구분선, 그림자 없음, 넓은 여백
- Header는 좌측 `A.P YOGA`, 우측 `BOOK A CLASS ↗`, `MENU`만 둔다.
- Hero는 100svh, 좌측 큰 `Practice Slowly. Live Fully.` 타이포와 우측 실제 수련 공간 사진으로 구성한다.
- Hero 아래에서는 This Week의 노란 그라데이션 패널이 스크롤에 따라 사진을 덮어 올라온다. `prefers-reduced-motion`에서는 일반 세로 흐름으로 바꾼다.
- 데스크톱 This Week는 7열, 모바일은 요일별 세로 목록이다.
- Studio는 좌측 설명·우측 사진, Classes는 좌측 아코디언·우측 이미지 격자, Rental은 대관 CTA와 사진으로 구성한다.
- 메뉴는 아이보리 전체 화면 오버레이이며 Studio, Schedule, Classes, Space Rental, Contact, Instagram 항목을 큰 글자로 제공한다.

`This Week`와 `Classes`는 실제 수업 예약 기능이 아니라 디자인·정보 안내용이다. 1단계 버튼은 수업 예약을 만들지 않으며 `수업 예약 준비 중` 안내 또는 문의 동선으로만 연결한다. 가짜 수업 예약 데이터나 동작하지 않는 BOOK 버튼을 제공하지 않는다.

## 1단계 공간 대관 기능

### 공개 흐름

1. 사용자는 랜딩의 `CHECK AVAILABILITY` 또는 `/reservation/rental`에서 대관 캘린더로 이동한다.
2. 과거가 아닌 날짜와 이용 가능한 고정 시간대 하나를 선택한다.
3. 이름, 연락처, 이메일, 예상 인원, 이용 목적, 요청 사항, 개인정보 수집·이용 규정 동의를 입력한다.
4. Turnstile과 honeypot을 통과하면 서버가 차단 일정과 중복 활성 예약을 재검증한다.
5. 성공하면 대관은 `pending`으로 저장되고, 관리자와 신청자에게 각각 이메일을 시도한다.
6. 화면은 예약 번호와 접수 완료 안내를 제공한다.

기본 시간대는 오전 09:00–12:00, 오후 13:00–16:00, 저녁 17:00–20:00이다. 과거·전체 차단·시간대 차단·`pending`·`approved` 대관은 선택할 수 없다.

### 관리자

`/admin`은 단일 관리자 이메일과 비밀번호 해시를 Cloudflare Secret에서 검증한다. 성공 시 만료형 HttpOnly, Secure, SameSite=Strict 세션 쿠키를 만든다.

관리자는 대기·승인·거절·취소·완료 필터, 예약 상세, 거절 사유, 관리자 메모, 월간 대관 현황, 날짜/시간대 차단, 시간대 라벨·시간·활성·순서를 관리한다. 모든 상태·일정 변경은 감사 로그에 기록하고 신청자 이메일을 시도한다.

### 1단계 D1 경계

이번 단계의 테이블은 다음으로 제한한다.

- `space_time_slots`
- `space_bookings`
- `space_blocked_slots`
- `admin_sessions`
- `email_deliveries`
- `audit_logs`

`space_bookings`는 `pending`과 `approved` 상태에 대해 `booking_date + time_slot_id` partial unique index를 가진다. 이메일 실패는 저장 성공을 되돌리지 않으며, 상태를 `email_deliveries`에 기록한다. 이름·연락처·이메일·예약 정보는 1년 뒤 매일 실행되는 cron이 삭제한다.

### 1단계 API

공개 API:

- `GET /api/space/availability?year=YYYY&month=MM`
- `GET /api/space/availability/:date`
- `POST /api/space/bookings`

관리자 API:

- `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/session`
- `GET /api/admin/space/bookings`, `GET /api/admin/space/bookings/:id`
- `POST /api/admin/space/bookings/:id/approve|reject|cancel|complete`
- `PATCH /api/admin/space/bookings/:id`
- `GET|POST|DELETE /api/admin/space/blocked-slots`
- `GET /api/admin/space/time-slots`, `PATCH /api/admin/space/time-slots/:id`

## 2단계 기존 수업 예약 서비스 연결

2단계는 기존 수업 예약 서비스를 새 Worker의 API 어댑터로 먼저 연결한다. 기존 D1과 사용자 데이터를 즉시 복제하거나 병합하지 않는다.

새 홈페이지는 다음 read-only부터 연결한다.

- 주간 수업 일정
- 수업 상세와 잔여석
- 기존 서비스의 예약/취소 URL 또는 API 동선

운영 검증 후에만 수업 예약 생성·취소, 관리자 수업 현황을 어댑터 API로 연결한다. 새 서비스와 기존 서비스의 사용자 식별은 이메일이 아니라 기존 서비스의 내부 사용자 ID 또는 별도 연동 키를 사용한다. 인증·CORS·CSP·API 오류 형식은 연결 전 계약으로 문서화한다.

새 플랫폼은 연결 실패 시 수업 영역에 기존 예약을 흉내 내지 않고, 예약 서비스의 원래 주소로 안전하게 안내한다. 대관 기능은 기존 수업 서비스 장애와 독립적으로 계속 동작한다.

## 3단계: 유료화 또는 규모 확대 후

수업 정원·대기·동시 예약과 회원 CRM이 운영 규모상 필요해질 때 검토한다.

- 단일 Durable Object SQLite 또는 유료 저장 구조로 쓰기 직렬화
- 회원·수강권·강사·역할 권한·알림 자동화
- 수업 예약·취소·대기·수련 기록
- 운영 통계·백업·내보내기·보관 정책 고도화

이 단계에서도 기존 DB를 한 번에 병합하지 않고, API 어댑터 검증과 별도 이관 계획을 거친다.

## 보안과 운영

`RESEND_API_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`, `TURNSTILE_SECRET_KEY`는 새 Worker의 Secret으로만 등록한다. 이전에 채팅에 노출된 Resend 키는 폐기하고 새 키를 사용한다.

공개 요청은 개인정보를 로그에 남기지 않는다. 입력은 서버에서 검증하고 D1 parameter binding만 사용한다. 관리자 로그인·대관 신청은 Cloudflare rate-limit을 적용한다. Worker preview에서 대관 신청, 이메일 기록, 승인/거절, 차단 일정, 모바일/데스크톱·reduced-motion 접근성을 확인한 뒤 도메인을 전환한다.

## 완료 조건

- 제공된 디자인의 레이아웃·색상·타이포·스크롤 오버레이가 랜딩에 구현된다.
- 공개 사용자는 공간 대관만 신청할 수 있고, 활성 대관 중복은 DB 수준에서 차단된다.
- 관리자는 대관 운영과 시간 차단을 수행하고 이메일 전달 상태와 감사 로그를 확인한다.
- 수업 예약·회원·수강권은 이번 출시에서 구현되지 않는다.
- 기존 예약 서비스는 DB 병합 없이 향후 API 어댑터로 연결할 수 있는 경계만 문서화된다.
