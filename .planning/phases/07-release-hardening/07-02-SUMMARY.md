# Security and accessibility review of the M4 additions

Priority 2 of the post-M4 order. Inline review by Claude of the new server surface and the one UI; no
independent reviewer.

## Security: checked
| Area | Finding |
|---|---|
| Cross-site requests | Session and OAuth cookies are `SameSite=Lax` (`secure` in production); state changes are POST-only, so cross-site POSTs arrive without the session. JSON or `image/jpeg` content types are also required on the write routes. |
| Authorization and isolation | `/api/ledger`, `/ledger/setup`, `/ledger/statement` resolve the user server-side (cookie or bearer) and use only that user's stored connection; Sheet ids never come from the client for reads/writes. Route tests cover user A vs user B. Spaces enforce membership server-side; `viewer_user_id` is the caller's own id. |
| Input limits | Receipt upload: UUID id, scan ownership for mobile, size checked from the declared length before reading, JPEG magic bytes. Statement: CSV/XLSX name check, base64 shape, 256 KB file, 100 rows, XLSX unzipped size capped at 8 MB. Create title trimmed, 1 to 80 chars. Drive search uses a fixed marker, no user text. |
| Output | Native return page escapes text, pins `lang` to en/id, sends a strict CSP, `no-store`, `no-referrer`. Invite and sign-in return paths are validated (`safeNextPath`, join-code pattern). |
| Data at rest | Ledger values cache and statement previews: memory, or remote only when encryption is configured (`encryptSecret`); per user and Sheet; TTL. Create claims store hashed keys, no user ids. |
| Dev-only surfaces | Agent bridge runs only when `__DEV__` (not in exports). `AUTO_APPROVE` and `FAIL_RECEIPT_PHOTO_ONCE` exist only in the test fixture, not the server. |

## Security: fixed
- `/api/ledger` and `/api/ledger/statement` read the whole body before checking its size; both now
  refuse an oversized declared `content-length` first (413).

## Accessibility
- New `e2e/a11y.web.mjs` sweeps all 18 screens: accessible names for every interactive element, WCAG
  2.2 minimum target size (24 × 24), image alternatives. It skips the UI SDK's hidden form proxies.
- Found and fixed: four text actions below 24 px tall on Web ("View all", "Choose photo",
  "Record manually", "Try a sample capture"); they now have a 32 px minimum. Sweep passes; preview flow
  passes.
- Not covered: connected-only screens (Spaces, statement review, top-up) by the sweep (they use the same
  `src/ui` parts); screen-reader walk-through on a device; contrast beyond the M2 token checks.

## Evidence
Root 192/192 and tsc clean (after the limit change); Expo typecheck clean; a11y and preview sweeps pass.
