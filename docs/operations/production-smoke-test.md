# A.P YOGA 운영 스모크 테스트

운영 주소: `https://apyoga.co.kr`

## 실행 원칙

- 배포 직후 먼저 비파괴 검사를 실행합니다.
- 실제 대관 신청은 한 건만 만들고 이름과 목적에 `운영 점검 테스트`를 명시합니다.
- 실제 관리자 비밀번호나 API 키는 명령 기록과 문서에 남기지 않습니다.
- 테스트 신청은 이메일 전달 상태를 확인한 뒤 반드시 취소합니다.

## 1. 비파괴 HTTP 점검

다음 주소가 `200`을 반환하는지 확인합니다.

```bash
for path in / /admin /reservation/rental /robots.txt /sitemap.xml; do
  curl -sS -o /dev/null -w "%{http_code} ${path}\n" "https://apyoga.co.kr${path}"
done
```

공개 API가 JSON을 반환하는지 확인합니다.

```bash
curl -fsS https://apyoga.co.kr/api/classes/content
curl -fsS https://apyoga.co.kr/api/space/guide
curl -fsS https://apyoga.co.kr/api/reservation-settings
curl -fsS https://apyoga.co.kr/api/space/config
```

## 2. 보안 헤더

```bash
curl -sSI https://apyoga.co.kr/ |
  grep -Ei '^(x-content-type-options|x-frame-options|referrer-policy|permissions-policy|content-security-policy):'
```

필수 값:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Content-Security-Policy`에 `frame-ancestors 'none'`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy`에서 camera, microphone, geolocation 비활성화

관리자·예약·API 검색 제외도 확인합니다.

```bash
curl -sSI https://apyoga.co.kr/admin | grep -i '^x-robots-tag:'
curl -sSI https://apyoga.co.kr/reservation/rental | grep -i '^x-robots-tag:'
curl -sSI https://apyoga.co.kr/api/space/config | grep -i '^x-robots-tag:'
```

각 응답은 `X-Robots-Tag: noindex, nofollow`여야 합니다.

## 3. 관리자 인증과 메뉴

1. `/admin`에 접속합니다.
2. 정상 ID와 비밀번호로 로그인합니다.
3. 다음 다섯 메뉴를 한 번씩 열어 데이터와 저장 버튼이 보이는지 확인합니다.
   - 홈
   - 대관 신청
   - 대관 일정
   - 수업 관리
   - 설정·기록
4. `/api/admin/session`이 `authenticated: true`를 반환하는지 확인합니다.
5. 로그아웃 후 다시 `/admin`을 열어 로그인 화면으로 돌아오는지 확인합니다.

실패 제한 점검은 운영 계정 잠금을 피하기 위해 배포당 한 번만 수행합니다. 틀린 비밀번호를 다섯 번 제출하면 마지막 응답이 `429`가 되고 “로그인 시도가 많습니다. 잠시 후 다시 시도해 주세요.”가 표시되어야 합니다. 테스트 후 15분 동안 기다린 뒤 정상 로그인을 확인합니다.

## 4. Turnstile 첫 진입

1. 새 시크릿 창에서 `/reservation/rental`을 엽니다.
2. 새로고침하지 않은 첫 진입에서 Turnstile 보안 확인 영역이 표시되는지 확인합니다.
3. 보안 확인 토큰이 준비되기 전에는 대관 신청 버튼이 활성화되지 않는지 확인합니다.
4. 보안 확인 완료 후 신청 버튼이 활성화되는지 확인합니다.
5. 개발자 콘솔에 Turnstile 스크립트 또는 CSP 차단 오류가 없는지 확인합니다.

## 5. 통제된 실제 신청과 이메일

가장 가까운 신청 가능 날짜와 시간대 한 개를 선택해 다음 형식으로 테스트 신청을 만듭니다.

- 이름: `운영 점검 테스트`
- 이메일: 운영자가 직접 확인 가능한 주소
- 목적: `배포 후 Turnstile 및 이메일 전달 점검`
- 요청 사항: 테스트 완료 후 관리자에서 취소할 신청임을 명시

확인 순서:

1. 신청 성공 화면과 접수 번호를 기록합니다.
2. 관리자 `대관 신청`에서 같은 신청이 `대기` 상태로 보이는지 확인합니다.
3. 신청자 접수 메일과 관리자 알림 메일을 확인합니다.
4. 관리자 상세의 이메일 전달 상태가 `sent`인지 확인합니다.
5. 신청 상태를 취소로 변경합니다.
6. 목록과 달력에서 취소 상태가 반영됐는지 확인합니다.

메일함 수신은 사람의 최종 확인이 필요합니다. 자동 점검에서는 Resend 요청 성공과 `email_deliveries`의 이메일 전달 상태까지만 판정합니다.

## 6. 배포 기록

배포 시각, Worker 버전 ID, 테스트 신청 ID, 이메일 상태, 발견한 오류를 운영 기록에 남깁니다. 실패한 단계가 있으면 다음 배포 전에 재현 절차와 수정 커밋을 함께 기록합니다.
