import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Radio, RadioGroup } from "@ui-sdk/react/radio";
import { ui } from "./tokens";
import { idFor, type ChipGroupProps } from "./types";

const c = ui.color;
const css = `
.z-chips-field { display: flex; flex-direction: column; gap: 7px; width: 100%; }
.z-chips-label { color: ${c.textSecondary}; font-size: ${ui.font.label}px; line-height: 19px; font-weight: 600; }
.z-chips { display: flex; flex-flow: row wrap; gap: 7px; width: 100%; }
.z-chip { all: unset; box-sizing: border-box; width: 31%; min-height: 41px; margin-bottom: 1px; display: flex; flex-direction: row;
  align-items: center; justify-content: center; gap: 5px; border: 1px solid transparent; border-radius: ${ui.radius.large}px;
  background: ${ui.legacy.sageWash}; padding: 7px 4px; color: ${c.textPrimary}; font-size: 11px; line-height: 15px; cursor: pointer; }
.z-chip[data-checked] { border-color: ${c.textPrimary}; background: ${c.textPrimary}; color: ${c.background}; font-weight: 600; }
.z-chip:focus-visible { outline: 2px solid ${c.focusRing}; outline-offset: 2px; }
`;

/** Web: UI SDK radio group; each chip is a radio named by its text. */
export function ChipGroup({ label, value, options, onValueChange, testID }: ChipGroupProps) {
  const id = idFor(label, testID);
  return (
    <Field className="z-chips-field">
      <style>{css}</style>
      <FieldLabel className="z-chips-label">{label}</FieldLabel>
      <RadioGroup className="z-chips" data-testid={id} value={value} onValueChange={(next: string | null) => { if (next) onValueChange(next); }}>
        {options.map(({ value: option, label: text, icon: Icon }) => (
          <Radio key={option} className="z-chip" value={option} data-testid={`${id}-${option.toLowerCase()}`}>
            {Icon ? <Icon size={15} color={option === value ? c.background : c.textSecondary} strokeWidth={1.8} /> : null}
            <span>{text}</span>
          </Radio>
        ))}
      </RadioGroup>
    </Field>
  );
}
