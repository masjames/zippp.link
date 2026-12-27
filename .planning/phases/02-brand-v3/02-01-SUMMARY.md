# M2 Brand v3 and web account picker

The Expo light theme now reads the ZIPPP-only shade families, semantic roles and legacy aliases from the supplied Brand v3 JSON. Shared Tamagui actions use the Brand v3 foreground, base, pressed, disabled and keyboard focus colors. The Home expense action and demo text, errors and active navigation also use semantic roles. The existing logo remains the source artwork.

The expense account field uses the React Select parts from @ui-sdk/core and @ui-sdk/react 0.1.0-beta.13 on web. The installed React and React DOM 19.3.0 and React types 19.3.0 meet the release requirements. Expo 58.0.25 / React Native 0.88.1 / Tamagui 3.3.3 use platform-specific resolution. The final Android source map contains AccountSelect.tsx and zero UI SDK modules. Android build evidence does not include a new emulator interaction run for M2.

## Verification

- Compared every imported shade family and alias with the provided JSON. All light and dark semantic references resolve to the canonical values. The app continues to use the light theme.
- Contrast ratios are 12.75:1 for primary text on canvas, 5.71:1 for secondary text on canvas, 5.23:1 for secondary text on surface, 5.44:1 for primary action, 8.62:1 for pressed action, 5.16:1 for the focus ring against canvas, and 7.58:1 for error text on canvas. Chromium also verified the rendered primary action's base color, 2px keyboard focus outline and pressed color.
- Chromium 360×715 and 390×844 confirmed a named Account combobox, listbox/options, selected state, arrow/Enter selection, focus return after selection and Escape, touch selection and outside dismissal. Saving an expense after selecting Cash used Cash at both sizes. No page errors during those checks.
- Root and Expo typechecks passed. Root tests 123/123 and Expo tests 22/22. Next build, Expo web static export and Android JavaScript export passed. GSD plan structure validation and Git whitespace check passed.
- Inspected Home beside the supplied warm references and Add expense beside the HTML prototype at both sizes. Home retains the three metrics, separate visibility controls, income/expense actions, Latest Spending and Capture navigation. Add expense retains the amount, categories, account/date row and Save placement. The darker primary action is intentional for contrast. Row ordering/date, icon details, header controls and spacing differ, and the web picker uses an anchored list. The 390×844 prototype keeps its shorter internal handset footer while Expo fills the viewport. This evidence covers these two screens and does not establish full inventory parity.

Evidence in evidence/ includes Home, Add expense and the open account picker at both target sizes, plus current prototype Add expense captures. Warm Home references are under apps/expo-compat/design/parity/.

Official React Select guidance: https://ui-sdk.dev/docs/react/components/select. Component and behavior documentation was checked against the 0.1.0-beta.13 package copy.

Next milestone: M3 app workflows. Continue from the local API by wiring account mutations and transfers to durable server state.
