# Task 3 구현 보고서

## 상태

- `ScheduleImageImport` 관리자 UI를 추가했다.
- 이미지 선택과 분석 진행 상태, 분석/적용 오류를 표시한다.
- 분석 결과는 서버에 저장하기 전 메모리 초안으로 유지하며 요일, 시작 시간, 제목, 순서를 수정할 수 있다.
- 초안 항목 추가와 삭제를 지원한다.
- `전체 시간표로 적용` 전에 저장된 전체 시간표가 교체된다는 한국어 경고와 `window.confirm` 확인을 제공한다.
- 적용 API와 후속 reload가 모두 성공한 경우에만 선택 이미지와 초안을 초기화한다.
- `AdminRentalDashboard`에서 multipart 이미지 분석 API와 PUT 일괄 적용 API를 연결하고 `ClassContentManager` 위에 배치했다.
- README에 관리자 가져오기 흐름과 `OPENAI_API_KEY` Worker secret 설정을 추가했다.
- 스타일은 기존 변경을 수정하지 않고 `src/styles.css` 끝에 전용 블록으로 추가했다.

## TDD 및 검증

1. RED: `tests/admin-schedule-image-import-ui.test.ts`를 먼저 추가했다.
2. `npm test -- --run tests/admin-schedule-image-import-ui.test.ts`
   - 예상대로 `ScheduleImageImport` 모듈이 없어 실패했다.
3. GREEN 구현 후:
   - `npm test -- --run tests/admin-schedule-image-import-ui.test.ts tests/admin-class-ui.test.ts`
   - 통과: 3개 테스트 파일, 7개 테스트(저장소 내 `.worktrees`의 중복 테스트 1개 포함).
   - `npm test -- --run`
   - 통과: 37개 테스트 파일, 161개 테스트.
4. `npm run build`
   - Task 3 외 기존 dirty 파일인 `ClassAccordion.tsx`, `SiteHeader.tsx`의 사용되지 않는 `onClassNotice` 매개변수 때문에 TypeScript 단계에서 실패했다.
5. Task 3 타입/번들 분리 검증:
   - `npx tsc -p tsconfig.app.json --noEmit --noUnusedLocals false --noUnusedParameters false`
   - 통과.
   - `npx vite build`
   - 통과.

## 우려 사항

- 저장소의 시간표 데이터와 화면은 `weekday 0=월요일`을 사용하지만, Task 1의 이미지 분석 프롬프트는 `weekday 0=일요일`을 지시한다. 현재 Task 3 편집 UI는 기존 저장소 의미에 맞춰 월요일부터 표시한다. Task 1 프롬프트를 월요일 기준으로 정정하지 않으면 AI가 반환한 요일이 저장 화면에서 하루씩 어긋날 수 있다.
- 전체 `npm run build` 실패 원인은 Task 3 금지 범위의 기존 사용자 변경이므로 이 작업에서는 수정하지 않았다.

## 후속 리뷰 수정 (2026-07-27)

### 수정 내용

- 이미지 분석 요청의 `weekday` 모델 계약을 저장소 기준인 `0=월요일`부터 `6=일요일`로 정정했다. 요청 프롬프트와 strict JSON Schema의 weekday 설명을 같은 매핑으로 명시했다.
- strict JSON Schema의 `items`에 `maxItems: 50`을 추가하고, 구조화 출력 제약이 적용되지 않는 경우에도 Worker가 51개 이상 응답을 거부하도록 런타임 검증을 추가했다.
- UI는 50개를 초과한 초안을 적용 버튼에서 비활성화하고 한국어 오류를 표시한다. 클릭 경로에도 같은 검사를 두어 `onApply` 호출 전 차단한다. 초안은 그대로 메모리에 유지되어 사용자가 항목을 삭제/수정할 수 있다.

### TDD 증거

RED:

```text
npm test -- --run tests/schedule-image-import.test.ts tests/admin-schedule-image-import-ui.test.ts
```

결과: exit 1. 기존 요청의 `weekday는 0(일요일)부터 6(토요일)` 문구, 누락된 `maxItems`, 51개 AI 출력 허용, UI apply guard 부재가 각각 실패로 확인되었다.

GREEN:

```text
npm test -- --run tests/schedule-image-import.test.ts tests/admin-schedule-image-import-ui.test.ts tests/admin-schedule-import.test.ts
```

결과: 3 files, 21 tests passed.

```text
npm test -- --run
```

결과: 37 files, 163 tests passed.

```text
npm run build
```

결과: Task 범위 밖의 기존 dirty landing 파일에서만 TypeScript가 실패했다.

- `src/components/ClassAccordion.tsx(10,43)`: `onClassNotice` 미사용
- `src/components/SiteHeader.tsx(6,42)`: `onClassNotice` 미사용

## 최종 리뷰 P2 수정 (2026-07-27)

### 수정 내용

- AI가 반환한 시간표 초안을 검증한 뒤 저장소의 weekday 순서(0=월요일~6=일요일), `displayOrder`, `startTime`, `title` 순으로 정렬한 복사본을 반환한다.

### TDD 증거

RED:

```text
npm test -- --run tests/schedule-image-import.test.ts
```

결과: exit 1. 순서가 뒤섞인 AI JSON이 입력 순서 그대로 반환되어 요일/표시 순서 정렬 기대값과 불일치했다.

GREEN:

```text
npm test -- --run tests/schedule-image-import.test.ts
```

결과: 1 file, 16 tests passed.

## 최종 리뷰 P2 MIME 스푸핑 수정 (2026-07-27)

### 수정 내용

- 업로드 파일의 선언 MIME(`image/jpeg`, `image/png`, `image/webp`)와 실제 JPEG/PNG/WEBP 매직 바이트를 요청 전에 대조한다. 불일치하면 base64 인코딩이나 OpenAI 호출 없이 기존 이미지 형식 오류로 거부한다.

### TDD 증거

RED:

```text
npm test -- --run tests/schedule-image-import.test.ts
```

결과: exit 1. PNG로 선언했지만 JPEG 바이트인 파일이 OpenAI fetch 경로로 진행했다.

GREEN:

```text
npm test -- --run tests/schedule-image-import.test.ts
```

결과: 1 file, 17 tests passed.
