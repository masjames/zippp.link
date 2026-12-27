import { readFileSync } from 'node:fs';

export const brand = JSON.parse(readFileSync(new URL('../../apps/expo-compat/src/design/brand-v3.colors.json', import.meta.url)));
const roles = {
  client: ['mineral', 100, 700],
  action: ['terracotta', 100, 800],
  confirmed: ['forest', 100, 700],
  pending: ['amber', 100, 800],
  ops: ['plum', 100, 800],
  blocked: ['crimson', 100, 700],
  context: ['paper', 100, 800],
};
export const palette = Object.fromEntries(Object.entries(roles).map(([role, [family, bg, ink]]) => [role, {
  wash: brand.families[family][bg], ink: brand.families[family][ink],
}]));
export const iconNames = {
  outline: 'arrow-down arrow-right badge-check banknote book-open calendar-days camera check circle-help clipboard-check coins database file-check file-spreadsheet file-text folder-open globe house image inbox key-round layers login logout monitor navigation receipt rotate-ccw route search settings shield-check shield-alert smartphone target user users wallet'.split(' ').map(name => ({ login:'log-in', logout:'log-out' }[name] ?? name)),
  brands: 'android expo google googledrive googlesheets nextdotjs redis vercel'.split(' '),
};
export const themeCss = `:root{--pz-paper:${brand.families.paper[50]};--pz-border:${brand.families.paper[200]};--pz-ink:${brand.families.forest[900]};--pz-secondary:${brand.families.paper[700]};--pz-accent:${brand.families.terracotta[700]}}\n${Object.entries(palette).map(([role, {wash, ink}]) => `.pz-${role}{--pz-wash:${wash};--pz-color:${ink}}`).join('\n')}`;

export function styleEraser({entities, connections}) {
  const ink = brand.families.forest[900];
  function roleOf(color) {
    if (!Object.hasOwn(palette, color)) throw new Error(`Unknown Eraser role: ${color}`);
    return palette[color];
  }
  return {
    entities: entities.map(entity => {
      const { tag, color = 'context', ...props } = entity;
      const role = roleOf(color);
      const surface = { color: role.ink, bgColor: role.wash, borderColor: role.ink, borderWidth: 1.5, styleMode: 'plain', cornerRadius: 'round' };
      if (tag === 'Group') return { tag, ...surface, bgColor: brand.families.paper[50], ...props,
        title: { fontSize: 18, typeface: 'clean', color: role.ink, bgColor: role.wash, ...props.title } };
      if (tag === 'DatabaseTable') return { tag, ...surface, titleBgColor: role.wash, bgColor: brand.families.paper[50], fontSize: 17, typeface: 'clean', ...props };
      if (tag !== 'Shape') throw new Error(`Unsupported Eraser tag: ${tag}`);
      return { tag, ...surface, ...props, ...(props.icon ? {iconProps: {color: role.ink, size: 'lg'}} : {}),
        texts: props.texts.map((text, i) => ({ color: i ? ink : role.ink, fontSize: i ? 17 : 20, typeface: 'clean', ...text })) };
    }),
    connections: connections.map(({ color = 'context', ...props }) => ({
      endArrowhead: 'triangle', lineWidth: 2, fontSize: 17, typeface: 'clean', ...props, color: roleOf(color).ink,
    })),
  };
}
