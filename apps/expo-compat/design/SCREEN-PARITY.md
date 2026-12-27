# Expo visual parity

The intended visual reference is `ZIPPP-Pivot-Kit/reference/ZIPPP-Prototype-v0.8.html`.
The HTML is the source for visual decisions; Expo/React Native is the implementation.
The HTML interaction and demo data are not production behavior.

## Design system

- Shared cross-platform primitives and theming: Tamagui 3.
- App icons: `lucide-react-native` with a consistent 1.8 px stroke.
- ZIPPP-owned tokens: `tamagui.config.ts`, based on the warm cream, forest green,
  sage, and terracotta palette, system font stack, 12 px card radius, and compact
  control radius.
- Keep copy in `spec/wording.txt` and keep mock state in the existing demo service.
- Prefer native controls when platform conventions matter; use the same tokens on web.

## Visual direction

This is an added acceptance criterion for the active UI goal: all 18 Expo screens
should use one polished visual language and map closely to their HTML references.
Use the Home screenshot supplied in the conversation and the three logo references
in `spec/` as the visual source: `Zippp Logo Variants-2.png`, `ZIPPP Layered Card
Logo-1.png`, and `Layered Terracotta and Sage Cards-3.png`.

- Keep the canvas warm cream, text forest green, and outlines warm neutral.
- Use the layered sage and terracotta card mark beside the `zippp.` wordmark.
- Use a soft peach Home spending card with the subtle card-like rings, a cream
  weekly/balance card, a sage income action, and a terracotta expense action.
- Show categorized spending with terracotta icons. Use muted gray for uncategorized
  spending. Keep income accents sage.
- Use library icons and keep numbers masked with one eye control beside each amount.
- Give each receipt waiting for review its own visible Review button.
- Promote repeated colors and controls into shared tokens so Android, Expo Web, and
  the HTML reference stay aligned.

## Screen inventory

Capture both the HTML reference and Expo implementation at the same viewport and
zoom. Use a 360 × 715 CSS px handset frame for the primary comparison, then check a
390 × 844 viewport for responsive behavior. Keep the selected language and demo
state the same in both captures.

| HTML screen | Expo screen | Observed comparison at both sizes |
|---|---|---|
| Welcome | `welcome` | Both use an upper introduction and lower action group. Expo keeps the Brand v3 mark and offers the sample workspace as the primary action. |
| Initial setup | `setup` | Expo uses labeled inputs and account-type chips. The native local flow saves an optional sample account and setup together. The web comparison shows the sample demo form. |
| Home | `home` | The three metrics, separate visibility controls, record actions and recent rows remain. The action shade and same-day row order differ. The warm Home match was verified separately. |
| Add expense | `expense` | The amount-first layout and category chips align with the refreshed reference. Expo Web uses the UI SDK account picker and native uses the account modal. |
| Capture receipt | `receipt` | The viewfinder, shutter, manual entry and mock capture align. Instructions extend below the fold at the smaller size. Camera permissions are separate runtime behavior. |
| Receipt Inbox | `inbox` | The pending count and per-receipt Review action are visible. Expo uses a receipt icon and labels its photo-free mock. The reference uses the supplied sample thumbnail. |
| Review receipt | `receiptReview` | Amount precedes merchant, account and date in both. Expo uses account chips and an ISO date, and exposes a separate Save for later action. The prototype thumbnail and optional details have no matching mock attachment or fields. |
| Record income | `income` | The amount comes first and the footnote explains the effects on balance and spending. Expo uses account chips and an ISO date field. |
| Activity | `activity` | Search comes before four filters. Rows separate dated category details from amounts and account names. Expo identifies the category, and same-day rows retain fixture order. |
| Transaction details | `transaction` | The saved amount, date and account are visible above the editable fields. Expo keeps the date read-only and uses a confirmed Undo action. |
| Spending details | `spending` | The total, category amounts and period transactions are visible together. Each transaction opens its details. Expo uses text totals for categories. |
| Accounts & balances | `accounts` | Expo now shows the everyday subtotal, account types and stronger amount alignment. Savings visibility remains separate. The add-account and transfer forms are inline and extend below the fold. |
| Cash flow | `plans` | Both show income, spending and upcoming amounts. Expo uses an inline cycle start setting and payment confirmation. The prototype also shows the active date range and cycle browsing. |
| Payment details | `bill` | Both open the populated Internet payment with its saved amount. Expo uses a plain-text due date and compact repeat/reminder toggles. Mark paid stays separate in Cash flow; the reference puts payment controls below the edit form. |
| Savings goal | `goal` | Expo shows saved and target amounts and the separate internal-transfer form. The prototype includes a progress bar and uses a different edit layout. |
| Coaching interaction | `coaching` | Both default to no suggestions. Expo uses one explicit opt-in action and a shorter explanation. |
| Settings | `settings` | Expo uses action rows and separate status labels. The prototype groups settings with switches and includes prototype-only sections. Native local Settings offers the Welcome preview. |
| Well-being check-in | `wellbeing` | Expo opens directly to a short optional reflection and calculates no score. The reference shows an introduction to a longer prototype. |

### Captures from 2026-11-22

The contact sheets pair current Expo Web renders with the HTML reference. Both
use the same clock and viewport. The receipt comparison uses the bundled
sample thumbnail in the reference and Expo's actual photo-free mock. The
[run manifest](parity/m3-2026-11-22/capture.json) records 36 comparisons with no
Expo page errors and no horizontal document overflow. The first run reproduced an
Expo Web hydration error during startup. The current export renders a stable
loading state until the browser can provide the viewport and date-sensitive data.

| Viewport | Welcome through Inbox | Receipt review through Accounts | Cash flow through Well-being |
|---|---|---|---|
| 360 × 715 | [Screens 1–6](parity/m3-2026-11-22/compare-360x715-1.png) | [Screens 7–12](parity/m3-2026-11-22/compare-360x715-2.png) | [Screens 13–18](parity/m3-2026-11-22/compare-360x715-3.png) |
| 390 × 844 | [Screens 1–6](parity/m3-2026-11-22/compare-390x844-1.png) | [Screens 7–12](parity/m3-2026-11-22/compare-390x844-2.png) | [Screens 13–18](parity/m3-2026-11-22/compare-390x844-3.png) |

The M3 audit reran all 36 comparisons with no Expo page errors or horizontal
page overflow. The updated Payment details captures open Internet from Cash
flow instead of selecting the blank form in the workbench. See the rerun
[manifest](parity/m3-audit-2026-11-22/capture.json) and the updated screens 13–18
boards at [360 × 715](parity/m3-audit-2026-11-22/compare-360x715-3.png) and
[390 × 844](parity/m3-audit-2026-11-22/compare-390x844-3.png). These supersede
only the Payment details scenario in the original boards, which are retained
as the 03-09 record.

These are viewport comparisons, not pixel-parity claims. The historical matches
below retain their original scope.

Reproduce the captures from the repository root with the installed browser binaries.

```sh
EXPO_NO_DOTENV=1 npm run export:web --prefix apps/expo-compat -- --output-dir /tmp/zippp-parity-export
node apps/expo-compat/design/parity/capture-app-parity.cjs /tmp/zippp-parity-export /tmp/zippp-parity-captures
```

## Comparison loop

1. Open the HTML prototype and the Expo `/rn/demo` route side by side.
2. Select the same screen and set both previews to the same handset dimensions.
3. Compare frame geometry first, then spacing, typography, line weights, colors,
   control sizes, and text wrapping.
4. Record each correction against the screen inventory before moving to the next
   screen. Promote repeated values into the shared Tamagui tokens or primitives.
5. Re-capture the screen after each change. Mark a screen matched only after the
   overlay/difference view has no visible layout drift at the target size.

The editable Pen design is `ZIPPP-RN-Parity.pen`; its image export is
`ZIPPP-RN-Parity.png`. Keep the HTML and Expo screenshots as the evidence for
each parity row. The generated Pen frames are visual references; the Expo
screens still need to be compared and individually marked as matched.

The latest visual direction board is `ZIPPP-RN-Parity-warm-v4.pen`, exported to
`ZIPPP-RN-Parity-warm-v4.png`. It uses the supplied warm Home and logo references,
with terracotta icons on the categorized Home rows and a visible Review button
on each of the two pending inbox receipts. Its sample Home data has no
uncategorized row, so the muted-gray state is covered by the Expo implementation
but is not shown in this board. This is a visual reference, not pixel-parity
evidence. Keep `ZIPPP-RN-Parity.pen` as the parity canvas: it retains the exact
HTML image layers used by the comparison scripts.

The first Pen pass contains 18 editable screen frames. The editor substituted
Roboto for the unavailable SF Pro font and used replacement icons, so treat it
as a mapped baseline rather than verified pixel parity. The Home row was checked
at 360 × 715 and 390 × 844. Its metric card proportions, action buttons,
transaction rows, navigation icons, and vertical rhythm now match the reference.
Approved differences are the `Everyday balance` label, separately masked This
week and Everyday balance amounts, the Settings gear in the header, and the
reference-aligned `Record expense` action copy. Captures are saved under
`parity/`. Add expense was refreshed in both the HTML and Expo versions with a
prominent amount field, quick category chips, and a compact account/date row. It
was checked at 360 × 715 with the same seed data; the header Settings gear is the
approved replacement for the prototype demo/profile controls. The Expo account
picker opens as a modal so the Save button keeps its position. The 360 × 715
captures are `parity/expo-expense-360x715-v7.png` and
`parity/reference-expense-360x715-v7.png`. Capture receipt now matches the HTML
viewfinder, shutter, photo/manual controls, and sample action. Its captures are
`parity/expo-capture-360x715-v3.png` and
`parity/reference-capture-360x715-v3.png`; sample capture opens the inbox with
the sample Groceries receipt. At that point, the other 15 comparisons were pending.

The warm visual pass is based on the supplied Home screenshot and the three PNG
references in `spec/`. Home was rechecked at both target sizes after the palette,
logo, card, transaction icon, and navigation updates. Its captures are
`parity/expo-home-warm-360x715.png`,
`parity/reference-home-warm-360x715.png`,
`parity/expo-home-warm-390x844.png`, and
`parity/reference-home-warm-390x844.png`. The HTML and Expo inboxes now show a
separate Review button on each pending receipt; Expo evidence is
`parity/expo-inbox-review-button-390x844.png`.

On 2026-11-18, the Expo debug build installed and ran on the Android emulator.
The local sample-receipt path was exercised from Capture through Inbox Review
and approval; the pending count returned to zero and Home spending increased by
the approved amount. Expense account selection also opened as a modal while the
Save expense action stayed in place. Android captures are
`parity/expo-android-home-local-demo.png`,
`parity/expo-android-capture-local-demo.png`,
`parity/expo-android-inbox-local-demo.png`,
`parity/expo-android-review-local-demo.png`,
`parity/expo-android-approved-receipt-local-demo.png`, and
`parity/expo-android-expense-account-modal-local-demo.png`.

On 2026-11-20, the Expo debug app launched to the seeded Home screen in the
`fresh` Android emulator after starting Metro with the localhost host mode. The
startup capture is `parity/expo-android-home-local-demo-2026-11-20.png`
(1080 × 2400 physical pixels, approximately 411 × 914 dp). This confirms a
fresh native preview launch, but it was not compared side by side with the HTML
at 360 × 715 or 390 × 844, so it does not change the 3-of-18 visual-match count.

The same emulator run exercised the local mock receipt path: Capture, sample
scan, Inbox, Review, and explicit approval. The mock disclosure appeared in
Inbox and Review. The pending receipt did not affect the dashboard; approval
added Rp95,000 to today's sample spending (Rp74,000 to Rp169,000). The updated
Home capture is `parity/expo-android-mock-scan-approved-2026-11-20.png` (1080 ×
2400 physical pixels, approximately 411 × 914 dp). This is local-flow smoke
evidence, not a new visual parity comparison; the 3-of-18 count is unchanged.

## Brand v3 and the web account picker (2026-11-22)

Home and Add expense were compared at 360 × 715 and 390 × 844 after the
Brand v3 pass. The canonical action shade is deeper than the historic reference
to improve contrast. The web expense account field uses the UI SDK Select list
and the Android bundle uses the existing native modal. See the
[M2 report](../../../.planning/phases/02-brand-v3/02-01-SUMMARY.md) and its
screenshots for observed differences and interaction checks. No additional
screen has been marked as visually matched.
