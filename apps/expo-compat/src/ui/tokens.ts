import { zipppColors, zipppTheme } from "../design/brand-colors";

/** Shared Brand v3 measurements so native and web components match. */
export const ui = {
  color: zipppTheme,
  legacy: zipppColors,
  radius: { control: 7, large: 12, sheet: 18 },
  height: { button: 43, buttonLarge: 48, input: 42, select: 37, option: 50 },
  font: { label: 12, input: 15, compactInput: 14, button: 14, choice: 12 },
} as const;
