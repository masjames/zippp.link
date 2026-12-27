# ZIPPP UI layer

Screens import only from `src/ui`. Each component has one props type in
`types.ts`, a React Native file, and a `.web.tsx` file built on Vercel Labs
UI SDK (agent-readable on web).

| Component | Native | Web (UI SDK) |
|---|---|---|
| `Button` | Tamagui `PrimaryAction` | `@ui-sdk/react/button` |
| `TextField` (`boxed`, `underline`, `amount`; optional `leading`/`trailing` icons) | `TextInput` | `field` + `input` |
| `Choice` | `Pressable` (selected state) | `toggle` |
| `SelectField` | bottom sheet of radios | `select` |
| `Tap` (designed card, row or icon button; `label` names it) | `Pressable` | `button` around the same RN content |
| `ChipGroup` (one choice, chips with icons) | `Pressable` radios | `radio` group |

Rules for agents editing screens:
- `label` is the visible text, the accessible name and the default `testID`
  (lowercase, dashed). Target elements by label in Maestro and in the web
  bridge (`window.zipppAgent.snapshot()` / `act()`, dev builds only).
- Copy comes from `spec/wording.txt`; never pass literal strings.
- Colors and sizes come from `tokens.ts` (Brand v3). No hex in screens.
- Screens use no bare `Pressable` or `TextInput`; wrap designed content in `Tap`.
- Lists of the same action get a unique `testID` (for example `review-<id>`).
- New component: add the props type, both files, and a row here.
