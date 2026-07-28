# A.P YOGA MVP 운영 안정화 설계

기준일: 2026-07-28

## 목적

공개 대관 MVP를 실제 운영 가능한 상태로 점검한다. 기능 범위를 넓히지 않고, 대관 접수·메일 알림·관리자 승인 흐름과 장애 추적·요청 제한만 보강한다.

## 포함 범위

1. 실제 테스트 접수 1건을 `apyoga.app@gmail.com`으로 생성한다.
2. 관리자 로그인 후 대기 예약을 승인하여 신청자·관리자 알림과 예약 상태 변경을 확인한다.
3. 테스트 예약은 확인이 끝난 뒤 취소하고, 테스트 데이터라는 관리자 메모를 남긴다.
4. Worker Logs를 활성화하고 전체 요청의 10%만 저장한다.
5. Cloudflare WAF Rate Limiting 규칙을 공개 접수와 관리자 로그인에 각각 적용한다.

## 제외 범위

- 기존 `APyoga_app` 예약 서비스 연결
- 결제·수강권·회원 기능
- 새 DB 테이블 또는 Durable Object 도입
- 고객에게 발송되는 운영 정책·템플릿의 변경

## 요청 제한 규칙

규칙은 `apyoga.co.kr` 및 `www.apyoga.co.kr`에서만 적용하고, 이전 서비스용 `api.apyoga.co.kr`에는 적용하지 않는다.

| 이름 | 조건 | IP 기준 제한 | 조치 |
| --- | --- | --- | --- |
| 대관 접수 보호 | `http.request.uri.path eq "/api/space/bookings" and http.request.method eq "POST"` | 1분에 5회 | 10분 차단 |
| 관리자 로그인 보호 | `http.request.uri.path eq "/api/admin/login" and http.request.method eq "POST"` | 10분에 10회 | 30분 차단 |

Turnstile·honeypot·서버 입력 검증·D1 활성 예약 중복 방지는 기존 상태를 그대로 유지한다.

## 관측성

`wrangler.toml`에 Workers Logs를 추가한다. 소규모 MVP인 점을 고려해 `head_sampling_rate = 0.1`로 운영하여 오류와 요청 흐름을 추적하면서 로그 비용을 제한한다. 민감한 예약 본문·이메일·전화번호는 로그에 추가하지 않는다.

## 점검 절차 및 성공 기준

1. 공개 대관 페이지에서 미래 날짜와 빈 시간대를 선택한다.
2. 테스트 신청을 제출하고 접수 이메일과 관리자 알림을 확인한다.
3. `/admin`에서 해당 예약을 승인하고 승인 이메일과 대관 가능 상태 변화를 확인한다.
4. 예약을 취소하고 이후 공개 캘린더에서 해당 시간대가 다시 신청 가능함을 확인한다.
5. Cloudflare Workers Observability에서 오류 없이 요청이 수집되는지 확인한다.
6. WAF 규칙을 배포한 뒤 규칙 상태가 활성인지 확인한다. 규칙 한도 초과를 실제로 유발하는 부하 테스트는 진행하지 않는다.

