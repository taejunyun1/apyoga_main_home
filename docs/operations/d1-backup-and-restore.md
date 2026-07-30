# A.P YOGA D1 백업·복구 절차

이 문서는 별도 유료 저장소 없이 Cloudflare D1 기본 기능을 이용하는 최소 운영 절차입니다. D1 Time Travel의 보관 기간은 플랜별로 다르며, **무료 플랜은 최근 7일** 안의 시점만 복구할 수 있습니다. 그보다 오래 보관해야 하는 시점에는 아래 SQL export를 별도로 안전하게 보관합니다.

대상 데이터베이스 이름은 `ap-yoga-space`입니다.

## 복구 전 확인

복구는 현재 원격 데이터베이스를 덮어씁니다. 먼저 신청 접수를 잠시 중단하고, 아래 세 가지를 모두 확보한 다음 복구합니다.

1. 현재 SQL export
2. 복구 직전 bookmark
3. 되돌아갈 목표 시각의 bookmark

Wrangler 로그인과 데이터베이스 정보를 확인합니다.

```bash
npx wrangler whoami
npx wrangler d1 info ap-yoga-space
```

## 1. 현재 데이터 SQL 내보내기

저장 폴더를 만들고 날짜를 포함한 파일로 원격 데이터 전체를 내보냅니다.

```bash
mkdir -p backups
npx wrangler d1 export ap-yoga-space --remote --output "backups/ap-yoga-space-before-restore-$(date -u +%Y%m%dT%H%M%SZ).sql"
```

이 파일에는 대관 신청자의 개인정보가 포함될 수 있습니다. Git에 올리지 말고, 작업이 끝나면 접근이 제한된 위치로 옮기거나 안전하게 삭제합니다.

## 2. bookmark 확인

먼저 **복구 직전 bookmark**를 조회해 별도 메모에 복사합니다. 복구 결과가 잘못됐을 때 이 값으로 되돌립니다.

```bash
npx wrangler d1 time-travel info ap-yoga-space --json
```

그다음 복구하려는 UTC 시각을 RFC3339 형식으로 조회합니다.

```bash
npx wrangler d1 time-travel info ap-yoga-space --timestamp "2026-07-30T03:00:00.000Z" --json
```

출력된 목표 bookmark와 시각이 의도한 장애 발생 전 시점인지 다시 확인합니다.

## 3. Time Travel 복구

목표 bookmark를 복사해 아래 명령을 실행합니다.

```bash
npx wrangler d1 time-travel restore ap-yoga-space --bookmark "TARGET_BOOKMARK"
```

시각을 직접 지정해야 한다면 아래 명령도 사용할 수 있지만, 먼저 `info`로 bookmark를 확인한 뒤 bookmark 복구를 권장합니다.

```bash
npx wrangler d1 time-travel restore ap-yoga-space --timestamp "2026-07-30T03:00:00.000Z"
```

## 4. 복구 후 확인

다음 순서로 운영 데이터를 확인합니다.

1. `/admin` 관리자 로그인
2. 대관 신청 목록과 상태
3. 차단 일정과 대관 시간대
4. 수업 시간표와 수련 소개
5. 네이버 예약 주소와 공간 안내
6. 공개 API `https://apyoga.co.kr/api/classes/content`
7. 공개 랜딩의 전체 시간표·네이버 예약·지도 링크

필요하면 원격 D1에서 행 개수도 직접 확인합니다.

```bash
npx wrangler d1 execute ap-yoga-space --remote --command "SELECT COUNT(*) AS bookings FROM space_bookings"
npx wrangler d1 execute ap-yoga-space --remote --command "SELECT COUNT(*) AS classes FROM class_schedule_items"
```

## 5. 잘못 복구했을 때 되돌리기

2단계에서 보관한 **복구 직전 bookmark**로 다시 복구합니다.

```bash
npx wrangler d1 time-travel restore ap-yoga-space --bookmark "BOOKMARK_BEFORE_RESTORE"
```

그 후 4단계의 관리자 로그인, 대관 신청 목록, 수업 시간표, 공개 API 검사를 다시 수행합니다. bookmark 복구도 불가능한 경우에는 1단계에서 만든 SQL export를 기준으로 별도 복원 계획을 세우고, 운영 DB에 바로 import하기 전에 로컬 D1에서 먼저 검증합니다.
