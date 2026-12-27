# ZIPPP PRD diagrams

`../PRD.md` remains the requirements authority. Figures summarize it; they are not product copy, a redesign, implementation evidence, or a release decision. The [figure atlas](rendered/atlas.html) shows the same figures outside the PRD and is the fallback linked from Markdown. See [desktop, tablet, mobile, and print review captures](review/README.md).

## Build and review

From the repository root:

```sh
# Only required to rebuild source artwork; no application dependencies change.
npm ci --prefix spec/diagrams --ignore-scripts
# Use Node 22.23.4+, 24.22.1+, or 26.12.1+ (within those release lines).
# Set CHROMIUM_PATH if local Chrome/Chromium is not in a standard location.
# When the prototype or its map changes, update its offline screen captures first.
node spec/diagrams/prototype-review.mjs
node scripts/build-prd.mjs --render-diagrams
# Repeat without npm packages or Chromium to rebuild from checked-in artwork:
node scripts/build-prd.mjs
node scripts/build-prd.mjs --check
# Local browser QA and screenshots:
npm run review --prefix spec/diagrams -- /tmp/zippp-prd-review
```

The full build validates Eraser diagrams against the installed 0.7.1 schema, treats warnings and degraded fonts as errors, checks measured node overlap, writes 2× transparent PNGs, and embeds the output into the standalone PRD and atlas. The regular build verifies the artwork input digest and per-asset hashes; `--check` also checks that both HTML files are current. Chromium rerenders are visually repeatable, not guaranteed byte-identical. Use the regular build when raster inputs have not changed. Responsive figures are generated from source whenever the PRD is built. No service, API token, external icon fetch, or CDN is needed. `CHROMIUM_PATH` is a path to a local browser, not a remote endpoint.

## Editing and visual grammar

- **Order:** `PRD.md` controls placement via `[Figure: Exact title](diagrams/rendered/atlas.html#fig-stable-id)`. Plain Markdown readers can open the atlas. The generated HTML expands each insertion and keeps its stable `#fig-*` anchor. The manifest specifies source, output, type, section, requirement links, and caption/alt text.
- **Choose a grammar:** Use `journey-detail` for parallel aim/action/touchpoint/friction/response/evidence; put emotion in the clearly hypothetical friction row. Use `flow` for the main sequence plus condition-labeled branches, `states` for event-labeled transitions between named states, `story` for before/after confirmation, `lanes` for numbered actor handoffs, `tree` for scope or navigation groups, `money` for accounting examples, and `strata` for hierarchy. Use Eraser `Shape`/`Group` for actual routing and `DatabaseTable`/`DatabaseRelationship` for cardinality. If a line would imply an undocumented transition, prefer a labeled group or separate figure.
- **Style by role:** Blue for interaction, terracotta for action/logic, forest for confirmation or user-owned records, amber for review/pending, plum for operations, crimson for blocked, and paper for context. Roles derive from Brand v3 in `theme.mjs`; do not enter arbitrary colors in figure sources. Repeat the meaning in labels and use outline icons for activities and local technology glyphs only where helpful. No icons are the sole label.
- **Eraser layout:** `sources/systems.json` contains editable stock-tag documents with semantic `color` roles. `theme.mjs` resolves those roles to documented Eraser paint properties before validation. Author explicit geometry, optional ports and field anchors, and label actions at the edge or node. Relationships use Crow’s Foot for cardinality. `equivalent` cards are required: use them to state precisely what the smallest screen or a non-visual reader needs, not just describe the drawing. Full-size uses a native checkbox and a focusable scroll region; overview and text require no horizontal scrolling.
- **Scope labels:** Caption each example, pending state, gate, and ambiguity honestly. “Confirmed” means a financial outcome or explicitly recorded evidence, not permission to distribute. Keep reference tables and exact identifiers in the PRD. Test in-context and offline before replacing the generated output.

## Highlights in the PRD text

Use a Markdown blockquote beginning with a labeled bold lead, such as `> **Data rule:** **The user owns the Sheet.** …`. Supported labels are Guide, Data rule, Requirement, Boundary, Evidence, Open decision, and Stop-ship. The generator maps them to the Brand v3 palette, and the printed label carries the meaning without color. Use highlights for summaries, not new requirements. To mark a word or short phrase in running text, bold its first useful occurrence in Markdown and add the exact phrase to `conceptRoles` in `prd-presentation.mjs`. Recognized phrases get a Brand v3 marker and stay bold; ordinary bold remains plain. This also works in table cells. Table row headings, priorities, and release statuses receive separate visual emphasis.

## Feedback mockups

Edit `mockups.mjs` for the prototype-style screen render and `sources/feedback-mockups.json` for screen order, alternative text, and numbered callouts. Run `node spec/diagrams/mockups.mjs` to regenerate the stamped offline JPEGs, or use the full `--render-diagrams` build. The regular generator validates and embeds the existing images and callouts; it does not need Chromium. Keep mockups illustrative, not app code or approved product copy.

## Low-fidelity sketches

Edit `sources/feedback-sketches.json` to describe a two- or three-panel comparison or flow using the reusable hero amount, rows, divider, field, and control blocks. The original sketches are retained as optional disclosures under the matching refined mockups. `build-sketches.mjs` uses pinned Rough.js 4.6.6 to prerender seeded SVG strokes; the full `--render-diagrams` build refreshes them, and the ordinary build only reads their checked-in output. Text remains HTML, controls are illustrations, and there is no runtime dependency or network rendering. Use these for discussion, not final app copy or specifications.

## Single-file PRD

`spec/PRD.html` is the only file needed for offline reading. The figure index points to in-page figures; the full screen map and all screenshots are embedded. Directly cited repository references are copied into the collapsible reference library as inert text, with selected code files for the two linked directories. The interactive prototype and Indonesian HTML run in isolated frames with no network access. The interactive prototype uses system fonts and bundles its local animation files. Markdown and the separate repository galleries remain editable/rebuildable; neither is required at viewing time. The HTML includes internal repository material, so share it only with the intended audience.

## Prototype screen map

The [30-screen visual map](prototype-review/index.html) is based on the generated `apps/expo-compat/design/prototype.html`, not the Expo screen list. Edit `sources/prototype-screens.json` for walkthrough recipes, controls, next-screen links and the Expo comparison. The capture script checks all registered IDs and reaches them through the actual click handlers where possible. Add account is deliberately inspected in isolation because its entrance is not wired in the generated HTML. Requests outside `file:` are blocked; the prototype’s font stylesheet falls back to local fonts. The script writes the full screen atlas and verification JSON. The PRD embeds all 30 screenshots in the horizontal journey and the detailed walkthrough. Assign every prototype screen once in `sources/journey.json`; the build checks coverage and stop order. Use notes to identify simulated, unwired, or missing paths. The normal generator checks the prototype and map source hashes to catch stale documentation.

## Tooling decision and attribution

Reviewed the [Eraser Diagrams 0.7.1 repository](https://github.com/eraserlabs/eraser-diagrams/tree/v0.7.1), README, Getting Started, customization guide, Node/CLI docs, document/tag schemas, and relationship/ERD fixtures. This is the JSON-based renderer, not the prior DSL. The published Node engine excludes the repo shell's Node 23.9.0; verified locally using cached Node 24.22.2 and Chrome 158.0.8127.108 on Intel macOS 13.7.8, with `playwright-core` 1.64.1. The synthetic smoke render returned PNG, HTML, and measured JSON with no warnings. The CLI does not expose SVG or measured JSON output. Stock lane labels are vertical; the HTML handoff grid keeps actors and labels horizontal, reflows on mobile, and does not require a second browser renderer. The Node API uses vendored font faces and a local `iconLoader`; rendering Chrome has a loopback-only proxy that prevents external requests. Pen was not used because its prompt flow requires an authenticated external agent.

Pinned licenses: Eraser Diagrams is MIT and the bundled Inter, JetBrains Mono and Shantell Sans fonts are OFL 1.1 (see the installed package). The local outline artwork is from Lucide Static (ISC, with inherited MIT notices); the technology glyphs are from Simple Icons (CC0, trademarks remain with their respective owners). The [notices](NOTICES.md) cover bundled assets. No app packages or lockfiles were changed.
