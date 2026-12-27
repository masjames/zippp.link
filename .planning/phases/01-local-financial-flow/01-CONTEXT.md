# Phase 1 decisions

User charter supplied the discussion and acceptance criteria. No unanswered product question blocks M1.

- Reuse existing Next API routing and pure financial operations where suitable; do not weaken current auth or dummy-preview denial.
- Development-only local adapters with persisted synthetic state. No real accounts, Google, OCR, billing or remote fallback.
- Manual expense plus mock capture -> Inbox -> correction -> explicit approval -> correct Home totals is the first vertical slice.
- Validate money/date/account on the server, durable retry keys and approved receipt deduplication, two isolated identities/Spaces.
- App/server restart persistence must be observed, not inferred from a build.
- Other demo screens retain existing local behavior until M3; clearly distinguish any unwired interactions.
- Do not commit. Sequential inline execution is the Codex adapter fallback; independent review is not claimed.

Research: existing Expo demo has pure operations but no HTTP; Next dummy-preview mode intentionally blocks writes. A dedicated `/api/local-finance` development gate can preserve existing real API auth. Node's built-in SQLite provides transactional local-only persistence without a new database dependency. Keep it in ignored `.data/local-finance/` and never open it in production. Local launcher must isolate configuration and prevent loading the repository's live dotenv files.
