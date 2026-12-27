# Phase 4 context: Real data integration

## Locked decisions

- Owner approved reusing the existing `zippp link` Web OAuth client. Its localhost callback is `http://localhost:3000/api/auth/callback`. Leave the registered client and its production/preview settings unchanged.
- Begin with a credential-free rehearsal of the existing Web callback, not mobile sign-in or a new OAuth implementation. The client name and callback come from the owner's Console excerpt; live readiness, test account and grant behavior are unverified.
- No Google or production calls and no credential reads. Stop before live verification for explicit call authorization and confirmation of a dedicated test account. Production mobile and web billing stay unchanged.
- Sheets is the eventual accepted ledger and Drive owns receipts; no second authoritative ledger. Scope all later operational data and disposable cache by authenticated user and Space.
- The owner requires explicit creation from inside ZIPPP. A manually prepared workbook is not the first Sheets acceptance test. Existing Expo Web wizard is reusable; authenticated native creation has not been verified. Live creation requires separate approval.

## First slice

04-01 verifies the existing browser OAuth handoff at the Next route boundary using synthetic responses and stores. It is not proof of an actual grant, Google integration, or Expo mobile auth.
