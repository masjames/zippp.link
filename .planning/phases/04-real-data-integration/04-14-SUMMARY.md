# 04-14: One UI direction and shared agent-ready component layer

Owner direction 2026-11-23: one app UI (the 18-screen Brand v3 app) for Android and Web (Expo Web). Other UIs are deleted only after the kept UI works and after a tar backup. Top-up moves into the new web UI before the Next `/app/**` pages go. Landing and admin stay. Vercel Labs UI SDK powers the web side of a shared component layer.

## Implemented
- `apps/expo-compat/src/ui/`: `Button`, `TextField`, `Choice`, `SelectField`. Each has one props type (`types.ts`), a React Native file and a `.web.tsx` UI SDK file (button, field+input, toggle, select). `label` doubles as the accessible name and the default testID. Brand v3 sizes in `tokens.ts`. Contract in `src/ui/README.md`.
- `startAgentBridge()` (web dev builds only): `createAgent` + `registerTools` with an `allow` that asks the person before any press. The prompt copy is `app.agent.confirmPress`.
- `demo.tsx` helpers (`button`, `field`, `choice`, account select) and its direct `PrimaryAction` uses now render through `src/ui`. The inline native bottom-sheet select moved to `SelectField.tsx`.

## Verified
- Expo typecheck clean; Expo tests 42/42.
- Expo Web dev at 412px: the expense screen renders unchanged, no console errors. `window.zipppAgent.snapshot()` lists the Account select (items, setValue) and the Save expense button (press).

## Gaps
- The expense amount/description inputs and several row/list elements still use raw RN elements; they move to `src/ui` in the 04-15 split.
- Native device render of the new layer not yet observed.
