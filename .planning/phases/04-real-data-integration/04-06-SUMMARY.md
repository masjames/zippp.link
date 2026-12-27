---
requirements-completed: [DATA-08]
---

# Brand v3 on connected Web Home and Sheet setup

The connected Expo shell now shares the Brand v3 mark and semantic colors used in the local app. Connected Home, Sheet setup and shared sign-in cards use the new surfaces and actions. No navigation, authentication, Google, billing or marketing behavior was changed. Other routes using the shared shell get the new chrome, but their internal styling and behaviors were not audited here. Connected Home still reports only facts supported by the legacy Sheet summary; it does not show synthetic income or balances.

- Chromium drove the actual exported `/rn` and `/rn/sheet` routes with mocked authenticated APIs. At 360 × 715 and 390 × 844 it checked the forest wordmark, Brand v3 background, no horizontal overflow, connected Home and Sheet content, and no page errors. It also checked the branded sign-in action and reran explicit creation, duplicate recovery, reload and uncertain-result cases.
- Captures: [Home 360](evidence/04-06/home-360.png), [Home 390](evidence/04-06/home-390.png), [Sheet 360](evidence/04-06/sheet-360.png), [Sheet 390](evidence/04-06/sheet-390.png).
- Root tests 143/143 and Expo 23/23; both typechecks, isolated Next build (106/106 static pages), Expo Web export, GSD plan structure and Git whitespace checks passed, exit 0. No Google or production calls. No deployment was performed.

The remaining work is connected feature and visual parity, not proved by a palette change. The original live Sheet creation evidence remains in `04-05-ATTEMPT.md`; original-session reopen was not observed.
