# PRD redesign: change report

## Deliverables

- [`PRD.md`](PRD.md) is the canonical, single-page English product requirements document.
- [`PRD.html`](PRD.html) is the generated, self-contained, accessible HTML counterpart.
- [`../scripts/build-prd.mjs`](../scripts/build-prd.mjs) regenerates HTML from Markdown without external packages. Run `node scripts/build-prd.mjs`; use `node scripts/build-prd.mjs --check` to verify no drift.

## What changed

- Reorganized the product around a short start-here overview, current release status, decision/evidence labels, and a linked contents list.
- Opened the PRD with the owner’s wording: “ZIPPP helps people feel more at ease with everyday money.” Replaced the three abstract questions in the opening and related figures with concrete examples. The cash restart concept remains a proposal. Regenerated the standalone HTML and verified it in offline Chromium at 1440, 768, and 390 px, with keyboard and A4 print checks.
- Preserved product contracts and identifiers, including goals, F1–F9, US-01–US-69, original S1–S6 gate stories, NF-* requirements, SHIP-01–SHIP-04, API routes, command names, data fields, billing constants, and error codes.
- Added complete journey, user/task flows, receipt swimlane, system boundaries, data model, screen map, design tokens, quality requirements, release gates, and milestone evidence.
- Made the 11-stop journey scroll horizontally with connecting arrows, previous and next links, and phase jumps. All 30 actual prototype captures link to their detailed walkthrough. Discover and Web top-up are labeled as outside the prototype. Verified the track at 1440, 768, and 390 px and tested keyboard scrolling, phase jumps, arrow links, screenshot links, and print in offline Chromium.
- Applied plain-language structure and HTML accessibility features: readable system typography, short sections, semantic headings/tables, keyboard skip link and focus, responsive table/code scrolling, print/high-contrast styles, no external scripts/fonts, and text-first diagrams.
- Kept the interactive prototype explicitly separate. It uses sample data and does not demonstrate connected-app behavior.

## Decisions kept open

The PRD does not resolve owner questions about success targets, performance targets, pricing/quota, beta top-up visibility, tester selection, Android distribution/signing, secondary-feature claims, final deletion/support wording, persona fit, emotional-journey research, or the boundary between the personal-ledger rule and separate Space asset/goal records. It retains the current no-go on invite-only Web until SHIP-02 and owner approval, Android until SHIP-03, and public Web until SHIP-04.

## Owner scope decision: OCR in the production release

The PRD now records OCR prefill as required under F3.11. The API catalog and the new Next.js technical section distinguish the deployed image reader’s input, outputs, and provider sequence from the connected client’s pending integration. Explicit approval is still the only path to a financial write, and the personal Sheet and Drive remain authoritative. SHIP-02 now explicitly checks OCR prefill and fallback; public Web and Android retain separate gates. The owner also confirmed one feature set for registered users on an approved channel and the same existing Web credit rules for OCR, including invitees. Provider handling and live connected enforcement still require verification. Documentation only: no code integration, credentials, provider calls, or deployment. The standalone review passed at 1440, 768, and 390 px with 40 figures, 65 tables, and offline print/keyboard checks.

## Whole-PRD reading highlights

The English PRD now has bold, labeled summaries in all 15 sections and all nine feature groups, with a six-color key for guides, ownership, requirements, boundaries, evidence/open decisions, and stop-ship rules. Short concepts are also highlighted inline across all 15 sections, in paragraphs and table cells, so the words themselves stand out. Existing story priorities and release statuses are emphasized, and table row headings are semantic. This is a presentation change, not new product scope. The isolated offline Chromium suite passed at 1440, 768 and 390 px, validating section coverage, color roles, 69 story labels, 65 tables, and print output.

## Refined prototype-style feedback mockups

Completed the mockup work started in the ZIPPP Claude pane. The six feedback figures now display 13 refined phone screens and three original prototype comparisons with numbered text callouts. Earlier wireframes are still available in a disclosure under each concept. The mockups preserve the Record income action and distinguish reported behavior, proposed interactions, and open accounting decisions. `node spec/diagrams/mockups.mjs` rendered all 13 screens. The isolated HTML review at 1440, 768 and 390 px verified the 16 screen images, keyboard access to the wireframes, no network or companion-file requests, and A4 export. The original prototype and Indonesian PRDs were unchanged. No product or release state changed.

## Feedback sketches

Six low-fidelity wireframes in §14 cover all ten feedback points: Money categories and savings, cycle switching, the bill forecast, per-wallet history and the date/time report, restart by confirmed balance adjustment, and optional reminders. They are discussion sketches; the period rule and treatment of adjustments remain open. Rough.js 4.6.6 runs only in the documentation build. The standalone HTML embeds decorative SVG and keeps labels and numbers as readable text. All 39 figures were checked in an isolated offline copy at 1440, 768 and 390 px: 117 screenshot captures, no overflow or external requests, and successful A4 print export. No app code, product copy, ledger behavior or release scope changed.

## Single-file HTML follow-up

`PRD.html` now contains the 30-screen map and captures, figure index, an interactive offline prototype, the Indonesian PRD, and directly linked planning, design, wording, and implementation references. Figures and references use in-document links; the source Markdown still links to the originals. Referenced text and code are inert, and the interactive prototype and Indonesian HTML run in sandboxed frames with networking blocked. The embedded prototype bundles local animation assets and uses offline system fonts. No original prototype or Indonesian files were changed.

Verification: rebuilt and checked with `node scripts/build-prd.mjs --check`. The browser suite opened only a copied `PRD.html` in an empty directory at 1440, 768 and 390 px, decoded all 30 map images, followed the embedded navigation to Cash flow, exercised the interactive prototype, and opened the Indonesian and OCR references. No companion-file or HTTP requests, missing assets, or browser warnings. Print export and keyboard zoom still pass. The output is about 4.9 MB because it includes all these copies. It is an internal document, not a public export.

## Home-first prototype and OCR follow-up

The PRD now starts with personal financial wellbeing: see balances and spending, check upcoming bills and payday, then take a useful next step. The [primary prototype map](diagrams/prototype-review/index.html) captures all 30 screens from `apps/expo-compat/design/prototype.html`. It links observed entrances and exits, identifies sample-only actions, and compares each screen with Expo. Three actual prototype screens appear in the PRD overview. The Add account design is shown, but is inspected in isolation: the visible button in Wallet balances does not open it, and the handler that does is registered for `wallets`, which has no generated screen. Other differences such as prototype payday’s last-day option, sample paid/unpaid toggle and demo transaction deletion are documented, not imported as requirements.

F3 now documents the existing PaddleOCR/DeepSeek pipeline, the legacy editable draft and hard flags, and the agreed reuse direction. In connected Expo, automatic prefill is not wired; the new documentation uses the existing `receipt.approve` path for one confirmed expense rather than the older Sheets append path. No provider calls, setup changes, billing changes, app edits, or release promotion occurred. Beta timing for OCR remains open.

Validation: `node spec/diagrams/prototype-review.mjs` captured 30 registered screens (one isolated), with 17 additional tap checks; the external font request was blocked, no live APIs were called, and no page errors occurred. `node scripts/build-prd.mjs --check` is current. The offline browser suite captured 99 figure images at 1440, 768 and 390 px with no overflow, preserved the 65 tables and keyboard zoom, decoded all 30 map images, and followed Home → Cash flow in the map. Desktop/mobile screenshot composition was inspected. The primary prototype and both Indonesian PRD files were left unchanged.

## Earlier diagram upgrade

The [standalone PRD](PRD.html) initially embedded 31 figures (33 after the follow-up). The [atlas](diagrams/rendered/atlas.html), [editable sources and build guide](diagrams/README.md), and [screenshot review](diagrams/review/README.md) are separate documentation artifacts. The three ASCII blocks were replaced; the prose and reference tables still hold the detailed requirements. Artwork is generated locally from structured JSON: four Eraser PNGs at 2×, and 27 responsive HTML figures. Plain Markdown readers can follow figure links to the atlas.

| PRD audit | Visual treatment |
|---|---|
| §1–2: Product, goals, scope | Ecosystem overview first. Decision, scope, and measurement tables remain authoritative; no proposed metric is drawn as an approved target. |
| §3: People and journey | All 11 stages at a glance, then four aligned detail groups with touchpoints, hypothetical friction, response, success evidence, and links. |
| §4–5: Tasks, money, receipts | Entry path and Home destinations, before/after balances and deltas, Rani storyboard, and separate capture/review and approval swimlanes. Sign-in/setup, retries, and disconnection remain linked from the full five-actor reference. |
| §6–7: Features and acceptance | Focused figures alongside F1–F9 for setup, workspace states, manual entry, receipt, duplicate prevention, corrections, money movement, bills, Space, disconnection, admin, and Web billing. User story rows and priorities stay text-first for exact acceptance wording. |
| §8–9: Screens and systems | Sitemap separates routes and screen families. System context, service boundaries, and canonical write path use Eraser, as does the personal workbook ERD. Space records have a separate figure; API and workbook field tables remain exact. |
| §10–12: Brand, quality, billing and analytics | Figures use Brand v3 roles, but do not change app tokens. Reliability requirements link to the retry transition diagram. Web billing gets a focused figure; constants, entitlements, and telemetry restrictions remain reference text. |
| §13–15: Evidence, open decisions, references | Release hierarchy shows evidence versus authorization and separates Android from Web. Open questions and glossary stay as prose, with links from figures where needed. |

Known ambiguities and limits: The Space policy question in §14 remains open; the diagrams show only its current separation from personal records. ERD lines are conceptual relationships for Sheet fields, not foreign-key constraints or promises about direct edits. Detailed scope, states, and exact cardinality notes remain alongside the drawings. Journey friction is hypothetical, not measured. No gates were advanced: SHIP-02 and owner approval still gate invite-only Web; SHIP-03 is distinct; public Web needs separate approval. M4 is not live receipt or statement proof. Production mobile stays off and iOS remains deferred.

### Diagram verification

- `node scripts/build-prd.mjs --render-diagrams` on Node 24.22.2 / local Chrome 158.0.8127.108: four Eraser schema-validated renders, no warnings, no measured node overlaps. The regular dependency-free `node scripts/build-prd.mjs --check` passes, as does `node --check` on the generator and tooling. The browser test uses no external services.
- `npm run review --prefix spec/diagrams -- <empty-output-directory>`: 93 figure screenshots plus in-context viewport captures at 1440, 768 and 390 px; no diagram/page overflow at default zoom, unresolved internal links, image failures, HTTP requests, or browser warnings. The skip link and four full-size toggles/scroll regions worked via keyboard on mobile width. All seven role pairs passed 4.5:1. A supplemental 360×715 forced-colors and reduced-motion smoke test found no page overflow and visible skip-link focus.
- Visually inspected desktop/tablet/mobile contact sheets, representative figures at full size, and A4 print pages for receipts, workbook, and release. Revised clipped labels and crossing ERD connectors, compacted the mobile journey, and separated the workspace and write transitions from generic step cards. The 50-page test PDF includes large diagrams and hides browser-only controls; long swimlanes continue across pages.
- Compared with the pre-edit Markdown: 65 tables preserved (one documentation-link row added to the references), 84 headings unchanged, and the US, NF, and SHIP identifier sets preserved. Both Indonesian PRD files match their pre-edit SHA-256 hashes. No product code, app package, production service, or release environment changed or ran. Browser coverage is Chromium, not a screen-reader study, Safari/Firefox sign-off, or scientific validation with readers.

## Earlier redesign: preservation and verification

The existing Indonesian `PRD.id.md` and `PRD.id.html` were left untouched. `README.md` and `spec/README.md` received targeted links to the new canonical files and generation command. Other pre-existing dirty/untracked work was not staged, committed, reset, cleaned, or deleted.

Validation performed: generator freshness and local-link/anchor checks; complete presence check for US-01 through US-69, F1–F9 subrequirements, NF groups, and SHIP-01–04; HTML parser check (balanced tags, unique IDs, 65 captioned tables, no scripts, all 132 Brand v3 palette values rendered as swatches); `node --check` and whitespace check. Playwright checks at 360×715, 390×844, 768×900, and 1280×900 found no document-wide horizontal overflow; tables scroll within their own regions. Keyboard smoke confirmed the skip link receives visible focus. Screenshots were written under `/tmp/zippp-prd-*.png`. These verify document artifacts only. They do not establish product, Preview, Android-device, or release readiness.
