# Admin bulk save design

## Goal

Let the administrator edit class schedules, class descriptions, and rental time slots before committing them. Provide both per-section and all-section save actions without changing the immediate operational actions for bookings, blocked slots, or schedule-photo imports.

## Scope

- Keep a local draft for three editable sections: rental time slots, weekly class schedule, and class descriptions.
- Show a section save button when that section has unsaved changes.
- Show a dashboard-level `변경사항 전체 저장` button when any supported section is dirty.
- Save sections in this order during a bulk save: rental time slots, weekly class schedule, class descriptions.
- On a failed section, preserve every unsaved draft and stop the bulk save. Show the existing admin error message.
- Keep booking status actions, date blocks, and image-import `시간표 적용` as immediate, explicit actions.

## Interaction

Each editable row updates only its local draft. Adding or deleting an item also updates the relevant draft. The section header displays a concise unsaved-change count and an `이 섹션 저장` button. The global action is placed in the admin header and is disabled while there are no changes or a save is running.

After a successful save, reload canonical server data and clear the corresponding dirty state. The global action advances only after each successful section. A screen-reader status message announces successful saves.

## Data flow

The dashboard owns draft state and dirty state. Existing create, patch, and delete API routes remain unchanged. Section saves calculate the difference between the original server snapshot and the draft, send the existing per-row requests, then reload. This preserves current audit-log behavior and validation.

## Validation and tests

- Unit-test dirty-state detection and deterministic bulk-save order.
- Test that a failed section leaves later sections unsaved.
- Keep current API contract, image import, and immediate-operation tests passing.
