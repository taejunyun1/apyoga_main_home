# 대체됨: A.P YOGA 공간 대관 예약 서비스 설계

> 이 문서는 대관 전용 구조를 다뤘다. 2026-07-26부터는 `2026-07-26-ap-yoga-operations-platform-design.md`의 통합 운영 플랫폼 설계가 이를 대체한다. 이번 구현 범위는 그 설계의 1단계인 랜딩 페이지와 공간 대관 MVP다.

기준일: 2026-07-26

## 목적과 경계

`apyoga_space`는 A.P YOGA의 공개 홈페이지와 공간 대관 예약을 제공하는 새 독립 서비스다. 기존 `APyoga_app`의 회원·수강권·수련 예약·강사·CRM·모바일 앱과 코드, 데이터베이스, 인증 세션을 공유하지 않는다.

기존 `APyoga_app`은 `archive/reservation-system-2026-07-26` 브랜치에 보존한다. 새 서비스는 `ap-yoga-space` Cloudflare Worker와 새 `ap-yoga-space` D1 데이터베이스만 사용한다.

## 기술 구조

- Frontend: React, TypeScript, Tailwind CSS
- Runtime: Cloudflare Worker with Static Assets
- API: 같은 Worker의 `/api/*` 경로
- Database: 새 Cloudflare D1 `ap-yoga-space`
- Email: Resend API
- Bot protection: Cloudflare Turnstile, 숨은 honeypot 필드, Cloudflare rate limiting
- Deployment: Worker preview에서 검증 후 `apyoga.co.kr`, `www.apyoga.co.kr`에 연결

Worker는 정적 React 결과물은 그대로 제공하고 `/api/*` 요청만 먼저 처리한다. 외부 서버, Supabase, Firebase, 기존 예약 시스템 API를 사용하지 않는다.

## 공개 홈페이지와 예약 흐름

공개 페이지는 공간 소개, 사진 갤러리, 이용 안내와 예약 섹션을 한 페이지에 제공한다. 예약 버튼은 예약 섹션으로 스크롤한다.

예약자는 월간 캘린더에서 미래 날짜를 고른 뒤 활성 고정 시간대를 하나 선택한다. 기본 시간대는 오전 09:00–12:00, 오후 13:00–16:00, 저녁 17:00–20:00이다. 과거 날짜, 날짜 전체 차단, 시간대 차단, `pending` 또는 `approved` 예약이 있는 시간대는 선택할 수 없다.

신청 폼은 이름, 연락처, 이메일, 예상 인원, 이용 목적, 요청 사항, 개인정보 수집 동의와 이용 규정 동의를 받는다. 이름은 2자 이상, 연락처·이메일 형식·인원 범위는 서버에서 다시 검증한다. 동의하지 않거나 Turnstile 검증에 실패하면 저장하지 않는다.

제출 순서는 Turnstile 및 입력 검증, DB 중복 방지, 예약 저장, 이메일 발송 기록 생성, 관리자 알림 및 신청자 접수 안내 전송이다. 이메일 실패는 예약 저장을 취소하지 않는다.

## 관리자 기능

`/admin`은 독립 관리자 계정 한 명을 위한 화면이다. 환경 Secret의 관리자 이메일 및 비밀번호 해시로 로그인하며, 성공하면 만료 시간이 있는 HttpOnly, Secure, SameSite 쿠키 세션을 만든다.

관리자는 다음 작업을 수행한다.

- 대기, 승인, 거절, 취소, 완료 상태별 예약 목록과 상세 조회
- 승인, 거절 사유 입력, 취소, 완료, 관리자 메모 변경
- 월간 캘린더에서 날짜별 예약 현황 확인
- 날짜 전체 또는 특정 시간대 차단과 해제
- 시간대 이름·시작/종료·표시 순서 변경과 비활성화

승인·거절·취소·완료 상태 변경은 신청자에게 결과 이메일을 보낸다. 상태 변경과 메일 발송 실패는 감사 가능한 전달 기록으로 남긴다.

## 데이터 모델

`bookings`는 예약 ID, 신청자 이름·연락처·이메일, 예약 날짜, 시간대 ID, 시작·종료 시간, 인원, 목적, 요청 사항, 상태, 관리자 메모, 거절 사유, 생성·수정 시각을 저장한다.

`time_slots`는 ID, 라벨, 시작·종료 시각, 활성 여부, 표시 순서를 저장한다. `blocked_slots`는 ID, 차단 날짜, 선택적 시간대 ID, 사유, 생성 시각을 저장한다. 시간대 ID가 비어 있으면 해당 날짜 전체가 차단된다.

`admin_sessions`는 랜덤 ID, 만료 시각, 생성 시각을 저장한다. `email_deliveries`는 예약 ID, 이벤트 종류, 수신자, 전달 상태, 실패 사유, 생성·전송 시각을 저장한다.

예약 생성 경쟁 상태를 막기 위해 `booking_date`와 `time_slot_id`에 대해 `pending`과 `approved` 상태만 대상으로 하는 partial unique index를 사용한다. 예약·차단·시간대 변경은 D1 parameter binding만 사용한다.

## API 계약

공개 API:

- `GET /api/availability?year=YYYY&month=MM`
- `GET /api/availability/:date`
- `POST /api/bookings`

관리자 API:

- `POST /api/admin/login`
- `POST /api/admin/logout`
- `GET /api/admin/session`
- `GET /api/admin/bookings`
- `GET /api/admin/bookings/:id`
- `PATCH /api/admin/bookings/:id`
- `POST /api/admin/bookings/:id/approve`
- `POST /api/admin/bookings/:id/reject`
- `POST /api/admin/bookings/:id/cancel`
- `POST /api/admin/bookings/:id/complete`
- `GET`, `POST`, `DELETE /api/admin/blocked-slots`
- `GET /api/admin/time-slots`
- `PATCH /api/admin/time-slots/:id`

관리자 API는 모두 유효한 세션이 필요하다. 오류 응답은 개인정보를 포함하지 않는 JSON 형식으로 반환한다.

## 이메일과 Secret

관리자 알림 수신자는 `apyoga.app@gmail.com`이다. 발신자는 Resend에서 인증된 `A.P YOGA <no-reply@apyoga.co.kr>`를 기본값으로 사용한다. 새 신청, 접수 확인, 승인, 거절, 취소, 완료에 대해 별도 제목과 내용을 보낸다.

다음 값은 코드나 Git에 저장하지 않고 새 Worker의 Cloudflare Secret으로만 등록한다.

- `RESEND_API_KEY`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH`
- `SESSION_SECRET`
- `TURNSTILE_SECRET_KEY`

`PUBLIC_TURNSTILE_SITE_KEY`, `ADMIN_NOTIFICATION_EMAIL`, `EMAIL_FROM`, `SITE_URL`은 공개 설정 또는 Worker 환경 변수로 둔다. 이전에 채팅에 노출된 Resend 키는 재발급한 뒤 등록한다.

## 개인정보와 보안

문의·예약 데이터는 D1에 1년 보관한 뒤 cron Worker가 매일 삭제한다. 삭제 전 관리자는 예약 상태와 메일 전달 기록을 확인할 수 있다. 공개 페이지와 관리자 화면 모두에서 개인정보를 클라이언트 로그에 기록하지 않는다.

공개 예약 API에는 Turnstile, honeypot, 입력 길이 제한과 WAF rate limit을 적용한다. 관리자 로그인에는 시도 제한을 적용한다. 쿠키는 `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/admin` 속성을 사용한다.

## 배포와 복구

새 Worker는 먼저 `workers.dev` 미리보기에서 검증한다. 빌드, 마이그레이션, 공개 예약, 이메일 전달, 관리자 승인 흐름, 모바일·데스크톱 화면을 검증한 뒤 `apyoga.co.kr`과 `www.apyoga.co.kr`의 연결을 새 Worker로 바꾼다.

`api.apyoga.co.kr`, 기존 `ap-yoga-reservation-crm` Pages 프로젝트, 기존 D1과 Secret은 변경하거나 삭제하지 않는다. 새 Worker에 문제가 생기면 두 공개 도메인을 기존 Pages 프로젝트에 다시 연결해 복구할 수 있다.

## 완료 조건

- 기존 앱과 새 대관 서비스가 서로 다른 Git 저장소, Worker, D1, Secret을 사용한다.
- 사용자는 이용 가능한 날짜와 시간대만 선택해 대관 신청할 수 있다.
- 활성 예약의 중복 저장이 DB 수준에서 차단된다.
- 신청은 D1에 남고 `apyoga.app@gmail.com`에 알림이 전달된다.
- 관리자는 `/admin`에서 로그인해 예약 승인·거절, 일정 차단, 시간대 조정을 수행한다.
- 기존 회원·수강권·수련 예약 서비스는 공개 홈페이지에 노출되지 않는다.
