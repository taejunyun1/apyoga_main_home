# 랜딩 CSS 리팩터링 설계

## 목표

현재 랜딩 페이지의 데스크톱·모바일 디자인과 인터랙션을 그대로 유지하면서, 한 파일에 섞인 CSS를 역할별로 분리한다.

## 범위

- `styles.css`에는 Tailwind 진입점과 전역 토큰·기본 요소 규칙만 둔다.
- 랜딩, 전체 시간표, 메뉴, 푸터 규칙은 `src/styles/landing.css`로 이동한다.
- 대관 예약 규칙은 `src/styles/rental.css`, 관리자 규칙은 `src/styles/admin.css`로 분리하며 선언값은 변경하지 않는다.
- 랜딩에서 반복되는 색상과 1px 구분선을 공통 CSS 변수로 치환한다.
- React 구조, 클래스 이름, 문구, 애니메이션 값, 반응형 breakpoint는 변경하지 않는다.

## 파일 경계

- `src/styles.css`: Tailwind 지시문, 색상·선·간격 토큰, 전역 reset
- `src/styles/landing.css`: 공개 랜딩 및 랜딩 오버레이의 데스크톱·모바일·reduced-motion 규칙
- `src/styles/rental.css`: `/reservation/rental` 규칙과 대관·관리자에서 함께 쓰는 `.rental-eyebrow`
- `src/styles/admin.css`: `/admin`과 시간표 이미지 가져오기 규칙
- `src/main.tsx`: 위 세 파일을 cascade 순서대로 로드

## 회귀 방지

- 정적 계약 테스트로 파일 경계와 import 순서를 검증한다.
- 기존 Vitest 전체 테스트와 production build를 통과해야 한다.
- 동일 브라우저·viewport에서 변경 전후 랜딩 전체 페이지 스크린샷을 비교한다.
- 허용되는 시각 차이는 0을 목표로 하며, 차이가 있으면 선언값이나 cascade 순서를 원복한다.

## 제외

- 대관·관리자 CSS의 토큰화 또는 선택자 정리
- HTML/React 마크업 변경
- 새 디자인, 새 애니메이션, 새 기능
- 배포
