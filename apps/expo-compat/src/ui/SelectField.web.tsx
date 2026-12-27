import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectLabel, SelectTrigger, SelectValue } from "@ui-sdk/react/select";
import { ui } from "./tokens";
import { idFor, type SelectFieldProps } from "./types";

const c = ui.color;
const css = `
.z-select { flex: 1; min-width: 0; width: 100%; color: ${c.textPrimary}; font: inherit; }
.z-select-label { display: block; margin-bottom: 6px; color: ${c.textSecondary}; font-size: ${ui.font.label}px; line-height: 19px; font-weight: 600; }
.z-select-trigger { display: flex; width: 100%; min-height: ${ui.height.select}px; align-items: center; justify-content: space-between; gap: 8px; border: 0;
  border-bottom: 1px solid ${c.borderControl}; padding: 4px 2px; background: transparent; color: inherit; font: inherit; font-size: 14px; }
.z-select-trigger span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.z-select-trigger:focus-visible, .z-select-item:focus-visible { outline: 2px solid ${c.focusRing}; outline-offset: 2px; }
.z-select-options { z-index: 5; box-sizing: border-box; min-width: var(--anchor-width); max-height: min(280px, var(--available-height, 280px));
  overflow: auto; padding: 4px; border: 1px solid ${c.borderControl}; border-radius: 8px; background: ${c.background}; color: ${c.textPrimary}; }
.z-select-item { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; padding: 0 8px; border-radius: 4px; }
.z-select-item[data-selected] { font-weight: 700; }
.z-select-item[data-highlighted] { background: ${c.balanceSurface}; }
`;

export function SelectField({ label, value, options, onValueChange, disabled, testID }: SelectFieldProps) {
  return (
    <div className="z-select">
      <style>{css}</style>
      <Select items={options} value={value} onValueChange={(next) => { if (next !== null) onValueChange(next); }}>
        <SelectLabel className="z-select-label">{label}</SelectLabel>
        <SelectTrigger className="z-select-trigger" disabled={disabled} data-testid={idFor(label, testID)}>
          <SelectValue />
          <span aria-hidden="true">⌄</span>
        </SelectTrigger>
        <SelectContent className="z-select-options">
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} className="z-select-item">
              {option.label}
              <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
