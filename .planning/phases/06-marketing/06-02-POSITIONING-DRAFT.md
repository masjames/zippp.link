# Positioning draft for zippp.link (for owner review; nothing shipped)

## Gap
The site sells the earlier product: photo receipts into a Google Sheet, credits per accepted read, for
kitchens, shops, sales recaps and reimbursement. The app is now a calm personal-finance companion: your
accounts, spending, bills and savings in one place, saved in your own Google Sheet, with payment
reminders and receipt photos in your Drive. Visitors would arrive expecting the old product.

## Proposed position
For people who want to know where their money stands without keeping a budget, zippp is a calm money
companion that keeps everything in a Google Sheet they own. Unlike budgeting apps, it asks for no
categories plan, no bank login and no new place to store your data.

Proof points that are true today (M4/M5 evidence): your own Sheet is the ledger; receipt photos go to
your Drive; Android and web share one app; payment reminders on the phone; statement import (CSV/XLSX)
with duplicate checks; nothing changes until you confirm it.

Do not claim: bank sync, AI reading of receipts in the connected app, iOS, unlimited free use, or any
price not in `src/lib/billing/config.ts`.

## Hero options (English / Indonesian)
A. "See your money clearly, without the work of budgeting." / "Lihat uangmu dengan jelas, tanpa repot
   bikin anggaran." Sub: "Your accounts, spending and bills in one calm place, saved in a Google Sheet you
   own." (Reuses the app's own promise; consistent first impression.)
B. "Where your money stands, in a Sheet you own." / "Posisi uangmu, di Sheet milikmu sendiri." Sub:
   "Record spending in seconds, see what is coming up, and keep every row in your Google Drive."
C. "Know what's left this month. Keep the data yourself." / "Tahu sisa uang bulan ini. Datanya tetap
   punyamu." Sub: "zippp turns everyday spending into clear answers and saves it to your own Google Sheet."

## Page outline (reusing existing landing components)
1. Hero (option above) with the Android/web app screenshot instead of the receipt-to-Sheet animation.
2. Three answers: Where do I stand? What's coming? What can I do next? (Home, Cash flow, Savings goal.)
3. Your data stays yours: Sheet tabs you can open and edit; Drive receipts; disconnect any time.
4. Everyday capture: record an expense, snap a receipt for later review, import a bank statement.
5. Reminders: bills with a reminder the day before (Android).
6. Shared Space for a partner or household (owner decision pending on scope, see v4 audit).
7. Founder note, FAQ, pricing (existing Web-only credits as configured), footer.

Persona pages (`/for-expenses`, `/for-purchasing`, `/for-sales`, `/for-reimbursement`) and the
competitor pages (`/vs-*`) describe the old product. Options: keep them as an archive with a notice,
redirect to the new home, or rewrite `/for-expenses` as "personal spending" and retire the business ones.

## SEO
Title: "See your money clearly, without budgeting · zippp" (id: "Lihat uangmu dengan jelas, tanpa
anggaran · zippp"). Description: "Accounts, spending and bills in one calm place, saved in a Google Sheet
you own. Android and web." Keep hreflang en/id, JSON-LD, sitemap; update the share image.

## Decisions needed
1. Hero option A, B or C (or your own words).
2. What to do with the business persona and competitor pages.
3. Analytics consent approach (banner or memory-only), from 06-01.
4. Whether to show Spaces on the site before the Space scope is settled.
