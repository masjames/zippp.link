# 07-04 local writer-safety checkpoint: NO-GO

The owner authorized only the synthetic local portion of 07-04. The plan remains incomplete. Preview, connected write enablement, 07-05, distribution and cleanup are out of scope.

## Local results

| Check | Result | Evidence |
|---|---|---|
| Existing connected-reducer, Google I/O and real ledger-route tests, with synthetic provider stand-ins and stripped environment | 12/12 passed: create/setup, mutation, sequential replay, RAW writes, per-user Sheet routing and existing same-process behavior. | `/tmp/zippp-07-04-writer-baseline.md` |
| Two independently loaded writers sharing one fake workbook | Failed: both distinct expenses were reported accepted at revision 2, but final read-back contained only one. The fake applies each batch atomically; the version check and write are separate. | `/tmp/zippp-07-04-two-writer-regression.log`, exit 1 |
| Committed but lost reply, retry with same key via other writer | Passed within the same scratch run: `replayed=true`, one expense, revision 3. This does not offset the distinct-update failure. | Same log, `LOST_REPLY` |

The exact command and test scope are in `/tmp/zippp-07-04-api-ready.md`. The two-writer regression exercises independent writer/adapter instances, not two deployed handlers or a real provider. No repair, builds, Git writes, provider calls or deployment were performed. No existing flag was changed.

## Stop condition and next decision

The loser was a confirmed financial update, so stop at the plan's no-go condition. Decide on a write model before proceeding: evaluate a workbook-scoped durable writer guard using existing operational storage, or an enforceable single-writer topology. Either must refuse writes when coordination is unavailable, prevent an unresolved or stale writer from committing after a successor, and address uncertain replies without duplicating accepted operations. A process lock or expiring lease alone is not proof, and neither option makes direct concurrent edits in Sheets atomic. Keep Sheets canonical and document what manual edits are supported.

After a design is chosen, prove the two-writer invariants, lost-reply and changed-workbook behavior, storage/encryption failure handling, client retry namespace and unlink/cache/preview invalidation. None of those outstanding checks, workbook compatibility, or the live approval checkpoint gets credit from this run.
