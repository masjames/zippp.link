# Sheets efficiency and edit-safety for the connected ledger

Priority 1 of the post-M4 order (owner: "do it all in order and based on priority").

## Problem (from the v4 audit)
Every `GET /api/ledger` read all seven tabs; every command read them again, read the revision cell and
rewrote all seven tabs. A manual edit made in Sheets between ZIPPP's read and write went undetected,
because the revision cell only moves on ZIPPP writes, so the edit could be overwritten.

## Change (`src/lib/ledger/google-io.ts` only; reducer and `connected.ts` unchanged)
- Change stamp = Drive file `version` (`files.get?fields=version`), which moves on any edit.
- Load: if the version equals the cached copy's, reuse it (disposable store: memory, or encrypted
  remote; per user and Sheet; 1 hour). Otherwise one full read, cached under the version seen first.
- Command: before writing, re-read the version; if it moved since the read, `readRevision` returns NaN
  and `mutateLedger` refuses with `LEDGER_CHANGED` (409). Nothing is written.
- Write only tabs whose rows differ from what was read; the cache entry is deleted before writing.
- Fallback: if Drive cannot report a version for the file (older grant without `drive.file`, or a file
  this client did not create), behave exactly as before (full read, revision cell). Errors from the
  version call never force re-consent; the following Sheets call still reports real auth failures.

## Cost per operation (Google API calls)
Load unchanged: 1 small Drive call (was 1 full 7-range batchGet). Command: version + (cache or full
read) + version re-check + 1 batchUpdate of changed tabs only (was full read + revision read + full
rewrite).

## Evidence
- New `src/lib/ledger/google-io.test.mjs` (4): cache hit after no change and refetch after an edit;
  an edit between read and write is refused with nothing written; a setup writes only Accounts,
  Settings and `_zippp_ops`, an expense adds Transactions but not Bills/Receipts; no Drive access falls
  back to the old full-read path.
- `src/app/api/ledger/route.test.mjs` stand-in now models Drive `version` (moves on writes and on the
  simulated manual edit) and asserts an unchanged second load does no batchGet.
- Root 192/192, root tsc clean.

## Open
- Not yet exercised live: Drive returning `version` for the app-created ledger (read-only call,
  covered by the existing live authorization; batch with the next live session).
- Transactions still grows without bound; whole-tab rewrite of Transactions on each expense remains
  (bounded by the person's own history). Measure before production.
