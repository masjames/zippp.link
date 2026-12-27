# PRD visual review

These contact sheets show all 40 figures. Use the [figure atlas](../rendered/atlas.html) to read the artwork at full size, or open the [30-screen prototype map](../prototype-review/index.html) for the actual prototype captures and click paths.

| Viewport | Captures |
|---|---|
| Horizontal journey | [Desktop overview](1440-journey.jpg), [Plan stop on phone](390-journey-plan-stop.jpg) |
| Next.js receipt reader | [Desktop](1440-nextjs-receipt-scan.jpg), [phone](390-nextjs-receipt-scan.jpg) |
| PRD highlights | [Inline concepts](390-inline-highlights.jpg), [requirements](390-requirement-highlights.jpg), [release evidence](390-release-highlights.jpg) |
| Refined feedback mockups | [Money comparison on desktop](1440-money-cards-sketch.jpg), [cash restart on phone](390-cash-reset-sketch.jpg) |
| Earlier wireframes | [Desktop](sketches-1440.jpg), [phone](sketches-390.jpg) |
| Prototype | [All 30 screens at a glance](prototype-contact.jpg) |
| 1440 px | [Desktop contact sheet](contact-1440.jpg) |
| 768 px | [Tablet contact sheet](contact-768.jpg) |
| 390 px | [Phone contact sheet](contact-390.jpg), [Home prototype figure](390-prototype-home.jpg), [embedded screen map](390-prototype-map.jpg), [interactive prototype inside the PRD](390-embedded-prototype.jpg) |
| A4 print | [Workbook ERD in the PDF](pdf-workbook.jpg) |

[Machine-readable results](results.json). `npm run review --prefix spec/diagrams -- <empty-output-directory>` recreates the full-size screenshot gallery, PNG contact sheets, and PDF. The figures were captured from the generated PRD markup at measured in-page widths and heights. The test copies only `PRD.html` to an empty folder and checks it in offline Chromium at each viewport. It also follows the screen map, runs the interactive prototype, and opens the Indonesian PRD and code references without companion files. These artifacts are documentation checks, not product or usability evidence.
