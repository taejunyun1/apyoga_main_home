# Admin save guard design

## Goal

Prevent accidental loss of unsaved admin edits and show the time of the most recent successful admin save.

## Scope

- When any registered draft section is dirty, register a browser `beforeunload` guard.
- The guard uses the browser’s native confirmation prompt for refresh, closing the tab, or navigating away.
- Clear the guard immediately after every registered section is clean.
- Show `마지막 저장: HH:MM` in the admin header after a successful section save, bulk save, booking action, calendar block action, or imported schedule apply.
- Keep the latest save time only for the active admin page session; do not add database storage or new API endpoints.

## Interaction

The existing global and section save buttons remain unchanged. The header shows `마지막 저장: 아직 없음` until an admin mutation succeeds, then displays Korean local time. Dirty state continues to come from the section registrations introduced for bulk save. Native browser confirmation text cannot be customized by web pages, which keeps the behavior dependable on desktop and mobile browsers.

## Validation

- Unit-test the predicate that decides whether an unload guard is required.
- Unit-test Korean save-time formatting with a fixed date.
- Verify saves clear the guard when all registered sections are clean and update the visible save time.
- Run the full existing test suite, build, contract smoke test, and production deployment check.
