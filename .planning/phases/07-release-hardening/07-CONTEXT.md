# Phase 7: Release hardening - Context

**Gathered:** 2026-11-25  
**Status:** Ready for local execution. Distribution and deployment are not authorized by this plan.

<domain>
## Phase boundary

Ship the existing connected personal-finance app with the least new work. Target an invite-only Web beta first, then Android once its signed release candidate passes on a physical phone. A ready Web channel does not wait for Android or iOS. Prove the journeys we put in front of users; do not rebuild the 18 screens.
</domain>

<decisions>
## Decisions

- **Owner:** Ship as fast as possible; iOS is deferred and coming soon, with no date promised. NATIVE-05 is still unverified.
- **Working launch assumption:** Gated Web pilot first. Android distribution (controlled APK or Play testing) and any public launch are owner decisions. Launch scope is personal Sheets ledger, manual money entry and balances, photos in the user's Drive with manual review, and statement import after live proof. Existing secondary features ship only with matching proof and claims.
- **Guardrails:** No new paid OCR, native billing, data migration, or provider migration. Keep server billing unchanged and Web-only; do not direct beta users to buy credits for an unavailable feature. Retain the Expo Android host. No real financial data in test accounts, secrets in bundles or logs, or automatic Git operations. Production mobile remains off.
</decisions>

## Release gates

| Gate | Evidence or approval required |
|---|---|
| **Local candidate** | Clean Web package and `/rn` smoke; accurate EN/ID privacy and release wording; exact build steps. This can start now. |
| **Invite-only Web** | Approved HTTPS Preview with isolated OAuth test accounts/credentials and durable storage; real signed-in journey, retry/isolation proof, and rollback drill. Owner verifies access restrictions and approves inviting users. No public CTA to Preview. |
| **Public Web** | Pilot gate passed; Google verification for actual scopes and domain confirmed, existing host plan commercially eligible, durable storage/encryption and provider quotas checked, support/deletion path and rollback ready. Owner approves opening Web separately. |
| **Android** | Signed release binary on a physical phone against Preview, with live consent/return and no dev bypass. Play requirements checked if using Play. Owner confirms package/signing and distribution; enabling production mobile would require separate authorization outside execution of this plan. |

**Owner update, 2026-11-25:** Google OAuth and Upstash are already ready. Reuse them; do not start provider setup again. Confirm the approved Preview binding, isolated test-user access and encryption at the 07-04 live gate. Android still needs a phone and owner-controlled signing/distribution. Share status only, not credentials.

<canonical_refs>
## Reuse and review

- `.planning/v4-MILESTONE-AUDIT.md`, `04-20-SUMMARY.md` and `04-24-SUMMARY.md` under `.planning/phases/04-real-data-integration/`: live test-account baseline. `07-01-SUMMARY.md` and `07-02-SUMMARY.md` here are engineering prerequisites, not release proof.
- `next.config.ts`, `scripts/copy-expo-web.mjs`, and `apps/expo-compat/src/demo/README.md`: same-origin `/rn` export, connected/demo distinction. `/rn` assets are ignored and not built by the plain Next build.
- `src/lib/ledger/connected.ts`, `google-io.ts` in the same directory, and `src/lib/google/ledger-cache.ts`: the current writer locks only within one process; Drive version checks are not an atomic compare-and-swap. Verify the two-instance scenario before shipping writes.
- `apps/expo-compat/src/connected-session.ts`, `src/lib/auth/native-oauth.ts`, and `apps/expo-compat/android/app/build.gradle`: native loopback origin, local-only handoff, placeholder identity/debug signing. Do not turn off those guards to make Preview pass.
- `spec/wording.txt` and `spec/themes/03-zippp-software-factory/zippp-context-for-claude.md` §7.17: wording authority and connected API contract. 07-03 corrected and tested EN/ID disclosures for ledger row access, temporary caching, and receipt storage; confirm they match the approved provider setup before public exposure.

Check current policy in official docs during execution: [Google OAuth verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification), [Sheets limits](https://developers.google.com/workspace/sheets/api/limits), [Upstash Redis pricing/limits](https://upstash.com/docs/redis/overall/pricing), [Vercel plans](https://vercel.com/docs/plans), [Play testing](https://support.google.com/googleplay/android-developer/answer/14151465), [Play target API](https://support.google.com/googleplay/android-developer/answer/11926878), [Play account deletion](https://support.google.com/googleplay/android-developer/answer/13327111). No cost or approval timelines assumed.
</canonical_refs>

<deferred>
## Out of first-release scope

iOS, notification ingestion (not local bill reminders), automated extraction expansion, shared ledger, new billing, full visual parity, and infrastructure or marketing rewrites. Do not treat M3 fixtures, M4 localhost live tests, or M5 debug-emulator results as release proof.
</deferred>
