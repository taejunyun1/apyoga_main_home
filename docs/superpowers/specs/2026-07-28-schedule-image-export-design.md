# Weekly Schedule Image Export Design

## Goal

Allow visitors who open the full weekly schedule to save the visible timetable as a PNG image in one action.

## Scope

- Add an `이미지 저장 ↓` button to the existing full-schedule dialog header.
- Capture only the weekly schedule content, not the dialog controls or page backdrop.
- Preserve the existing yellow gradient, black rules, Korean copy, and seven-day layout in the exported image.
- Download a PNG named `ap-yoga-weekly-schedule-YYYY-MM-DD.png`.
- Disable the button while generating the image and show a concise retry message if generation fails.

## Architecture

`ScheduleOverlay` owns a ref to the schedule-only content and local export state. The browser-only `html-to-image` package renders that ref to a two-times-resolution PNG; a temporary anchor triggers the download. A small exported filename helper is tested independently so the downloaded name remains stable.

## Constraints

- No Worker, D1, admin, or schedule-data changes.
- Do not capture the close/download controls.
- Do not add external image assets or send visitor data to a third party.
- Keep keyboard focus, Escape-close behavior, reduced-motion handling, and responsive schedule layout unchanged.

## Failure Handling

If browser image generation rejects, retain the open dialog, restore the enabled button, and render `이미지 저장에 실패했습니다. 다시 시도해 주세요.` beneath the header controls.
