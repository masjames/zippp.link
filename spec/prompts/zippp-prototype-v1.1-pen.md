# Pen prompt: ZIPPP prototype v1.1

Create an editable, clickable **ZIPPP Prototype v1.1** in Pen. Start from the existing v1 Pen board and its interactive HTML preview. Duplicate the board first and give the new preview its own entry point if you export HTML. Leave the original v1 board, source, and published URL untouched. This is a design iteration with sample data, not a PRD approval, production implementation, or release.

ZIPPP helps people feel more at ease with everyday money. The first thing I want to learn from this prototype: can someone tell what they have today and what will be left after bills? Then: if they missed a few weeks of entries, can they start tracking Cash again without making up purchases?

Keep v1’s warm visual style, typography, illustrations, and Today / Activity / Money navigation. Today stays the starting screen. Change the screens that support these tasks; keep unrelated screens and flows as they are. Aim for plain labels, clear dates, large tap targets, and readable numbers on a phone. Don’t use color alone to distinguish types of money. Keep Record income available where it already is; do not add an income headline or a three-number header.

## 1. Make Money easier to read

- Keep one prominent balance for spendable wallets. If savings is excluded, name the headline accordingly, such as “In your wallets.” Give the forecast, recorded spending, and savings distinct treatments. Savings should look like money set aside, not this cycle’s spending.
- Make the forecast readable at a glance: **Rp2,840,000 in wallets − Rp800,000 in bills = Rp2,040,000 estimated left until 25 Dec.** Tap the forecast to see the exact unpaid bills used in the calculation, with names, amounts and due dates. Use the same estimate on Today, Money and Cash flow wherever they show it. Use a fixed demo date and bills before payday; leave overdue and cutoff policy open outside this fixture.
- Put the period picker next to **Recorded spending**, not in the page header. Default to the current payday cycle and show its actual dates, e.g. **25 Nov to 24 Dec**. Let people browse previous cycles or calendar months. Period changes update spending and its Activity drilldown only. The wallet balance, savings, bills and current forecast stay unchanged. Show one empty period. Preserve the existing Payday setting rather than redesigning it.

## 2. Go from a wallet to its history

- Money → Wallet balances → tap the **Cash** row to open Activity already filtered to Cash. Show the wallet filter and how to clear it. Keep a separate, labeled wallet edit action.
- Tapping a spending total should open Activity with the same period. Show a sample internal transfer from each of its two wallet views, once in unfiltered Activity, and never in recorded spending.

## 3. Restart Cash from what was counted today

- From Cash, offer a quiet “Adjust cash balance” action. Let the person enter what they counted, review the comparison, then choose **Confirm** or **Cancel**. Start with **Rp100,000 recorded → Rp70,000 counted → −Rp30,000 adjustment → Rp70,000 new Cash balance**.
- Nothing changes until confirmation. On confirm, show one clearly labeled **Cash balance adjustment** in Activity. Don’t ask for a merchant or invent purchases or dates. The adjustment changes the current balance and forecast, not spending, income or savings. With the shared fixture above, wallets become **Rp2,810,000** and the estimate becomes **Rp2,010,000**, while the included bills still total **Rp800,000**. Cancel, unchanged amounts and repeated confirmation must not add another adjustment.

## 4. Try correcting a transaction date

- Show date editing on an ordinary manually recorded expense. Let a saved date change move that expense between periods in Activity and Recorded spending without changing today’s balance. Keep time editing and new tracking reminders out of this iteration.

## Make it usable for the next Pen review

Wire the changed paths as a single prototype with shared sample state, including Back and Cancel. Don’t just place screenshots side by side. No real sign-in, Google writes, data calls, OCR, billing, or deployment. Keep the demo resettable. Keep new wording as draft Pen copy; don’t edit the app or `spec/wording.txt` during this pass.

When the first pass is ready, open the v1.1 preview on **Money** for review. Show me how to click through (1) the forecast to its bills, (2) a different spending period to Activity, and (3) Cash history to adjustment preview and confirmation. List the frames you created and anything still simulated or unwired so we can iterate in Pen before turning it into requirements.
