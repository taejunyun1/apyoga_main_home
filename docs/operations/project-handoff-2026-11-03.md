# 홈페이지·공간 대관 프로젝트 인계

확인일: 2026-11-03 (한국시간)

## 현재 기준

- 로컬 저장소: `apyoga_space`, 원격 저장소: `taejunyun1/apyoga_main_home`
- 공개 홈페이지: `https://apyoga.co.kr/`
- 공간 대관 신청: `https://apyoga.co.kr/reservation/rental`
- 운영 관리자: `https://apyoga.co.kr/admin`
- Cloudflare Worker: `ap-yoga-space`
- 운영 D1: `ap-yoga-space` (`wrangler.toml`의 `DB` 바인딩)

홈페이지와 공간 대관은 이 저장소의 `src/`, `public/`, `migrations/` 및 Worker가 함께 담당한다. 공간 대관 신청과 이용 가능 시간, 수업 콘텐츠 및 예약 설정은 운영 D1에 저장되며 Git 저장소에 복사하지 않는다.

## 자료 위치

- 홈페이지 콘텐츠·화면: `src/content/`, `src/components/`, `src/styles/`, `public/images/`
- 공간 대관 신청·관리: `src/features/public/`, `src/features/admin/`, `src/worker/`
- 데이터베이스 구조: `migrations/`
- 운영 점검 및 D1 백업: `docs/operations/production-smoke-test.md`, `docs/operations/d1-backup-and-restore.md`
- 이관한 브랜드 원본: `assets/source/`
- 이전 홈페이지 분리 계획·설계 원본: `docs/archive/legacy-homepage-and-reservation-archive-*.md`

`public/images/ap-yoga-splash.png`는 이전 `APyoga_app/source/splash.png`와 동일하다. 로고와 SVG 원본은 이전 저장소에서 별도로 복사했다. `docs/archive/`의 문서는 작성 당시의 기록이며 현재 배포 절차가 아니다.

## 이전 앱 프로젝트와의 관계

`APyoga_app`의 이전 앱 소스와 빌드 산출물은 2026-11-03에 로컬 휴지통으로 옮겼다. 이전 Git 이력과 미커밋 변경이 포함된 별도 작업 트리, Git에서 제외한 이전 DB 백업은 보존한다. 그 D1은 공간 대관 D1과 별도이며, 같은 날 조회 시 `space_` 또는 `rental_` 이름의 테이블이 없었다. 기존 수업 예약 기록을 공간 대관 신청으로 가져오지 않았다.

Cloudflare의 이전 앱 Pages `ap-yoga-reservation-crm`에는 도메인이 연결되어 있고, 이전 D1에는 회원·예약 데이터가 남아 있어 삭제하지 않았다. 앱용 Preview 배포는 제거했다.

2026-11-03에 홈페이지, 대관 신청 경로, 공개 공간 설정 API와 수업 콘텐츠 API가 HTTP 200을 반환하는 것을 확인했다. 실제 대관 신청이나 관리자 로그인은 테스트하지 않았다.

## 운영 시 주의

현재 `wrangler.toml`에는 운영 도메인과 운영 D1이 설정되어 있다. DB를 새로 만들거나 교체하지 말고, 배포 전 [운영 스모크 테스트](production-smoke-test.md)와 [D1 백업·복구 절차](d1-backup-and-restore.md)를 확인한다. D1 내보내기에는 신청자의 개인정보가 포함될 수 있으므로 `backups/`는 Git에서 제외한다. 비밀번호·비밀키는 저장소에 기록하지 않는다.
