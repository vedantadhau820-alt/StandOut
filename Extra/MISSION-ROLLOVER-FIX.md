# Mission rollover fix

## Behavior
- Startup restores saved missions before the scheduler evaluates deadlines or resets the daily earning counter.
- A saved expired occurrence is settled using its persisted penalty flags and the saved daily count for the deadline day (when available), then recurring tasks are refreshed to the current IST period.
- Normal failure is still −1 IP unless the shared daily earning cap was reached; Hardcore failure is still −5 IP, with the balance floored at zero.
- Recurring tasks clear their completion/overdue/deduction flags and update their deadline when their recurrence period changes. A deadline already in the current or a future period is preserved.
- When several days have been missed, settle only the saved occurrence rather than manufacture penalties for intervening days. If the current occurrence's own deadline has also passed, it is independently eligible for a penalty.
- Nonrecurring missions do not reset; their existing penalty flags prevent a repeat deduction.
- Scheduler runs on startup, every 30 seconds while loaded, and on focus/pageshow/visibility restoration. Mission completion also invokes the scheduler before evaluating a deadline.
- Bumped the service-worker app-shell cache so an updated deployment can pick up the fix. No localStorage reset or data migration is required.

## Tests
From the project root, run `node scripts/mission-rollover-tests.mjs` with Node 22+. The suite uses a fake clock, in-memory storage and mission DOM fixtures. It covers 14 rollover scenarios, repeat checks and simulated restoration. Existing startup coordinator, legacy compatibility, app-part3 compatibility and season progression tests also passed. Chromium live-browser navigation was blocked by the execution environment, so real-browser and deployed service-worker behavior remain unverified.

## Packaging
The archive contains the active outer project from the supplied ZIP. Its commented-out legacy `JS/app.js` remains unchanged. The nested legacy project and `.git` history are not included. This is intended to be copied over the active project without deleting browser storage.
