# Phase 09 research: existing evidence and free-tool limits

Public documentation checked 2026-12-09. Recheck current terms when an owner configures anything. No tenant settings, accounts, deployments, or real telemetry were inspected or changed.

## What already exists

- [08-03](../08-prototype-v1-1/08-03-PLAN.md) added an eligible date-only action without replacing the old transaction editor. [08-05](../08-prototype-v1-1/08-05-SUMMARY.md) accepted bounded local verification, not full visual parity. `TransactionScreen.tsx` still renders the broader form. Historical `apps/expo-compat/design/SCREEN-PARITY.md` uses v0.8; use the approved v1.1 HTML for this audit.
- Debug snapshot only, 2026-12-09: read-only `dumpsys meminfo -s` on verified `fresh` x86_64 Android 16 AVD, resumed package `com.anonymous.zipppexpocompat`, PID 4967. Whole-app PSS 549,851 and 549,675 KiB (about 537 MiB); native heap about 337 MiB PSS. Fixture revision 17 had 14 transactions and 3,874 bytes serialized state. This is not a controlled startup, leak, release RAM, or physical-phone result. Use [Android Macrobenchmark](https://developer.android.com/topic/performance/benchmarking/macrobenchmark-overview) or Perfetto on a profileable non-debuggable target.
- Current connected read path checks Drive version, can reuse user/workbook-scoped encrypted Redis or process-RAM values, and returns one snapshot. App holds the last confirmed snapshot in RAM. Web localStorage holds pending intent, not the read cache. The current Activity list maps all matching rows. [07-04](../07-release-hardening/07-04-PLAN.md) owns pending scope, unlink invalidation and writer safety; no writer guard is proven. [PRD knowable targets](../../../spec/PRD.md#performance-and-quota) remain unset.
- Existing Vercel Analytics is not an alerting stack. No Sentry or health endpoint was found in the inspected app/source files. [07-04](../07-release-hardening/07-04-PLAN.md) calls for OAuth/retry/throttling evidence in authorized Preview; it does not set up continuing monitoring.

## Use only the verified no-cost options

| Tool | Published free scope | Decision / caution |
|---|---|---|
| [Sentry Developer](https://sentry.io/pricing/) | One user, 5,000 errors/month and email alerts; Developer has no additional paid volume. | Errors only at first, without session replay or personal/financial data. No paid trial or upgrade. |
| [UptimeRobot Free](https://uptimerobot.com/pricing/) | 50 monitors, five-minute checks, [one status page](https://uptimerobot.com/terms/) on its URL; commercial use explicitly allowed. | Monitor approved app liveness only first. Public page and claims beyond liveness require approval. |
| [Google API Dashboard](https://cloud.google.com/apis/docs/monitoring) | Built-in [non-chargeable Google API metrics](https://cloud.google.com/stackdriver/pricing), [Sheets quotas without per-request charges](https://developers.google.com/workspace/sheets/api/limits), and [no-charge Drive Standard Tier](https://developers.google.com/workspace/drive/api/guides/limits). | Verify the existing project's tier; stay out of paid Scaled Tier and custom telemetry. Quota budgets and access approval still matter. |
| [Upstash Redis Free](https://upstash.com/pricing/redis) | 500,000 commands/month, 250 MB storage, 10 GB/month bandwidth. Published pricing says card entry upgrades a free database to pay-as-you-go. | Reuse existing dashboard where eligible. Do not downgrade, add payment, buy capacity, or infer writer durability/failover from price. |
| [Better Stack](https://betterstack.com/pricing) and [Vercel Hobby](https://vercel.com/legal/terms) | Advertised free use is personal or non-commercial respectively. | Neither is the free commercial choice. Approved existing host logs can be reviewed; hosting eligibility is a separate release decision. |

[Owner setup checklist](09-08-SETUP-CHECKLIST.md) has the steps and stop points. None of these tiers promises uptime, zero-cost hosting for the app, or a tested connected writer.
