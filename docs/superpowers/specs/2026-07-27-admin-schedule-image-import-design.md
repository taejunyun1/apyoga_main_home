# 관리자 시간표 이미지 인식 설계

## 목표

관리자가 `/admin`에서 월간 시간표 이미지를 한 장 업로드하면 AI가 주간 수업 항목을 초안으로 추출하고, 관리자가 확인·수정한 뒤 기존 주간 시간표 전체를 교체할 수 있게 한다.

## 범위

- JPG, PNG, WEBP 한 장만 허용하고 5MB 이하로 제한한다.
- 이미지는 분석 요청에만 쓰고 Worker, D1, 브라우저 저장소에 보관하지 않는다.
- AI는 `weekday`, `startTime`, `title`, `displayOrder`만 반환한다. 종료 시간, 날짜 범위, 난이도 표시는 현재 데이터 모델에 저장하지 않는다.
- 기존 시간표는 분석 단계에서는 유지한다. 관리자가 최종 적용할 때만 전체 교체한다.
- 수업 예약, 결제, 회원, 기존 예약 서비스 연동은 추가하지 않는다.

## 흐름

1. 인증된 관리자가 이미지 파일을 선택하고 `시간표 분석`을 누른다.
2. 브라우저는 multipart 요청으로 이미지를 `POST /api/admin/classes/schedule/import`에 보낸다.
3. Worker는 파일 형식·크기·OpenAI Secret 존재 여부를 검사하고, 이미지 데이터를 OpenAI Responses API로 전달한다.
4. 모델은 한국 요가 시간표를 읽고 JSON 초안 `{ items: [{ weekday, startTime, title, displayOrder }] }`만 반환한다.
5. Worker는 반환 JSON을 다시 검증하고 정렬된 초안만 브라우저에 응답한다. 분석 오류나 읽을 수 없는 이미지는 DB를 변경하지 않고 오류로 응답한다.
6. 어드민은 초안을 기존 수업 관리 행과 같은 입력 UI로 보여 준다. 관리자는 각 행을 수정·삭제하거나 항목을 추가할 수 있다.
7. `전체 시간표로 적용`을 누르면 `PUT /api/admin/classes/schedule`에 확정 항목 배열을 보낸다.
8. Worker는 모든 항목을 검증한 뒤 기존 `class_schedule_items`를 새 목록으로 교체하고, `audit_logs`에 `class_schedule_bulk_replaced`를 기록한다.

## 보안·비용 경계

- `OPENAI_API_KEY`는 Cloudflare Worker Secret으로만 읽으며 클라이언트 응답·로그·D1에 넣지 않는다.
- import와 적용 API는 기존 관리자 세션을 반드시 요구한다.
- 원본 이미지를 영구 저장하지 않으며, 분석 결과도 관리자가 적용하기 전에는 브라우저 메모리에만 둔다.
- 이미지 입력은 `detail: "original"`로 보내 작은 한국어 텍스트를 읽기 좋게 한다. OpenAI 이미지 인식은 한국어·작은 글자를 잘못 읽을 수 있으므로 최종 적용 전 편집 단계를 필수로 둔다.
- 분석 한 번은 OpenAI API 사용량으로 과금될 수 있다. 자동 재시도·백그라운드 분석은 만들지 않는다.

## 구현 구성

- `src/worker/schedule-image-import.ts`: 파일 검증, OpenAI Responses 요청, JSON 파싱·검증.
- `src/worker/routes/admin-classes.ts`: import와 bulk-replace 관리자 API.
- `src/features/admin/ScheduleImageImport.tsx`: 업로드, 분석 중 상태, 편집 가능한 초안, 최종 적용 UI.
- `AdminRentalDashboard.tsx`: 수업 관리 위에 import UI를 배치하고 적용 뒤 dashboard reload.

## 검증

- 인증되지 않은 import·apply 요청은 401을 반환한다.
- 잘못된 형식·5MB 초과·누락 Secret·잘못된 AI JSON은 DB 변경 없이 오류가 된다.
- 올바른 AI JSON은 월~일(0~6), `HH:MM`, 제목, 순서 규칙을 통과한 초안만 반환한다.
- bulk apply는 기존 항목을 정확히 교체하고 감사 로그를 남긴다.
- 전체 테스트·빌드·계약 점검·원격 배포 후 실제 `/admin`에서 업로드부터 적용까지 확인한다.
