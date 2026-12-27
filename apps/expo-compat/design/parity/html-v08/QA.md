# ZIPPP HTML v0.8 mapping

## Output

`../../ZIPPP-RN-Parity.pen` contains all 18 measured screen mappings, preserving the original screen IDs and canvas arrangement. Reopen the file to load the disk changes: the currently running editor does not reload changes made by the headless CLI.

Reference: `ZIPPP-Pivot-Kit/reference/ZIPPP-Prototype-v0.8.html`. Source hash and capture settings are recorded in `source.json`. The production HTML was not edited.

## Scope and states

- 400 CSS-pixel screen width; 844 minimum height.
- Cash flow, Payment details, and Settings expand to 903, 963, and 1193 pixels to expose content that otherwise scrolls.
- Demo date fixed to 17 November 2026 for reproducible comparisons.
- Inbox and Review use one ready sample receipt to show their actual controls; other screens use the prototype's default demo state.
- Text, fields, rows, panels, and navigation containers are editable. Original SVG icons, the CSS brand mark, camera treatment, and certain complex decorations are retained as rendered image assets.
- Each screen includes a disabled `QA · Exact HTML reference (enable to compare)` image layer.

## Verification checklist

- [x] All 18 HTML routes mapped to the existing 18 screen frames.
- [x] Layouts inspected using paired reference/canvas contact sheet, `comparison.png`.
- [x] Long-screen content exposed; no bottom content intentionally cropped.
- [x] Warm colors, spacing, alignment, transaction ordering, masked metrics, and selected states taken from the HTML.
- [x] Reference contrast preserved rather than redesigned; no accessibility certification claimed.
- [x] Text line-wrap artifact corrected; closed receipt-details content excluded.
- [x] Dates match the Chromium reference's day/month/year presentation.
- [x] Expo web build passed: `EXPO_NO_DOTENV=1 npm run export:web`.
- [x] TypeScript check passed: `npx tsc --noEmit`.
- [ ] Editable layers are not strictly pixel-identical: system-font rendering, native input affordances, and some border rendering differ between Chromium and the canvas. See `metrics.json`. The disabled HTML reference layers preserve the exact source captures for comparison.

The visual mapping is not a change to Expo application behavior or production data contracts.
