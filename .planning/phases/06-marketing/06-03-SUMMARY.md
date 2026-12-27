# Landing rewritten for the personal-finance app (owner decisions 2026-11-24)

Decisions: hero A; rewrite `/for-expenses`, redirect the other persona and comparison pages; analytics
without device storage; mention Spaces briefly.

## Changes
- Hero: "See your money clearly, without the work of budgeting." (id: "Lihat uangmu dengan jelas,
  tanpa repot bikin anggaran."), sub about one calm place saved in a Sheet you own, Android and web.
  Hero image: real screenshots of the app's Home in the in-memory preview (sample data only):
  `public/landing/app-en.png`, `app-id.png` (picked up by `landingAssets`).
- New `PersonalFeatures` section: three answers (Where do I stand? What's coming? What can I do next?),
  your data stays yours, record in seconds (expense, receipt for review, statement import), reminders
  (Android), share a Space. Old-product testimonials (ImpactProof) and the business template gallery
  removed from the home page; persona page testimonials removed too.
- FAQ rewritten: where data lives, no bank login, iPhone not yet, editing the Sheet yourself, how to stop.
  No prices, no AI-reading or bank-sync claims.
- Meta title/description, share-image alt, JSON-LD slogan and feature list moved to wording keys
  (`seo.*`) with the new message. The JSON-LD price offer is unchanged (billing unchanged).
- `/for-expenses` and `/id/for-expenses` rewritten as personal spending. `/for-purchasing|sales|
  reimbursement` and `/vs-*` (en and id) redirect home with temporary (307) redirects. Nav, footer,
  sitemap and JSON-LD list only listed pages (`LISTED_PERSONAS`, `LISTED_COMPETITORS` empty); empty
  compare menu and footer column are hidden.
- Analytics: PostHog `persistence: "memory"` and `respect_dnt: true` (no cookie or localStorage).
- Wording backup before this rewrite: `~/zippp-wording-pre-m6-landing-2026-11-24.txt`. No em dashes.

## Evidence
Isolated production build passed; `/` and `/id` titles show the new message; redirects 307 as listed;
sitemap lists home, for-expenses, pricing and legal pages only. Audit at 390 and 1280 px: no page
errors, no accessibility findings, 82 to 200 KB (home grew by the hero PNG), LCP under 0.7 s. Headline
period wrap fixed after visual review. Root 192/192, tsc clean. Owner viewed it on a local build.

## Not done
Pricing page copy still describes credits for receipt reads (billing unchanged); review with the
pricing owner. Persona page hero animation still shows receipt rows landing in a sheet.
