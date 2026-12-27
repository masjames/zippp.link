import { defaultConfig } from "@tamagui/config/v6";
import { createTamagui } from "tamagui";

import { zipppColors, zipppTheme } from "./src/design/brand-colors";

export { zipppColors, zipppTheme };

const config = createTamagui({
  ...defaultConfig,
  tokens: {
    ...defaultConfig.tokens,
    color: {
      ...defaultConfig.tokens.color,
      ...zipppColors,
      ...zipppTheme,
    },
    radius: {
      ...defaultConfig.tokens.radius,
      control: 7,
      card: 12,
    },
  },
});

export const tamaguiConfig = config;
export default config;
export type Conf = typeof config;

declare module "tamagui" {
  interface TamaguiCustomConfig extends Conf {}
}
