import brand from "./brand-v3.colors.json";

type Theme = { [Role in keyof typeof brand.semantics]: `#${string}` };

export const zipppTheme = Object.fromEntries(
  Object.entries(brand.semantics).map(([role, token]) => [role, token.value]),
) as Theme;

// Compatibility names for screens migrating to the semantic roles.
export const zipppColors = brand.legacyTokens;
