# Marketing site technical audit and fixes (positioning unchanged)

Priority 4 of the post-M4 order, part 1. The marketing site (Next `src/app`, `src/components/landing`)
was audited from an isolated production build with no environment file (no real services).

## Result
`/`, `/id`, `/for-expenses`, `/vs-expensify` at 390 px and 1280 px: 74 to 97 KB transferred, largest
contentful paint 0.27 to 0.67 s, no page errors, one `h1`, `lang` set, every link and button named,
every image with `alt`, every non-inline target at least 24 × 24 px (after fixes).

## Fixed
- Copy rules: 35 em dashes removed from `spec/wording.txt` (meta, hero, personas, referral, stories,
  founder, comparison disclaimer; English and Indonesian), meaning unchanged. Backup:
  `~/zippp-wording-pre-emdash-2026-11-24.txt`.
- Hardcoded marketing text: the share-image alt in `layout.tsx`, `opengraph-image.tsx` and the
  `seo.ts` fallback now read `meta.ogAlt` from the wording file.
- Target size: footer links and the template link were 18 to 20 px tall; now `min-h-6` (24 px). The
  decorative "→" is hidden from screen readers.

## Owner decisions (not changed)
- **Analytics consent.** PostHog already sends page views only (no autocapture, no session replay) but
  stores a visitor id in a cookie/localStorage without asking. Consent-based options: a consent banner,
  or `persistence: "memory"` (no device storage; unique-visitor counts become per page load).
- **Positioning.** The site still sells the earlier receipt-to-Sheet product ("You still do manual
  recap?", kitchen buys, reimbursement, credits per accepted receipt), while the app is now a calm
  personal-finance companion on the user's own Sheet. Draft for review: 06-02.

## Evidence
Root 192/192, root tsc clean, isolated `next build` passed; audit script re-run after the fixes on a
fresh server (an earlier run had hit a stale server and is disregarded).
