import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import type { AccountSelectProps } from "./AccountSelect";
import { zipppTheme as color } from "./brand-colors";

const styles = `
.zippp-account-select { flex: 1; min-width: 0; color: ${color.textPrimary}; font: inherit; }
.zippp-account-label {
  display: block; margin-bottom: 6px; color: ${color.textSecondary};
  font-size: 12px; line-height: 19px; font-weight: 600;
}
.zippp-account-trigger {
  display: flex; width: 100%; min-height: 37px; align-items: center;
  justify-content: space-between; gap: 8px; border: 0;
  border-bottom: 1px solid ${color.borderControl}; padding: 4px 2px;
  background: transparent; color: inherit; font: inherit; font-size: 14px;
}
.zippp-account-trigger span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.zippp-account-trigger:focus-visible, .zippp-account-item:focus-visible {
  outline: 2px solid ${color.focusRing}; outline-offset: 2px;
}
.zippp-account-options {
  z-index: 5; box-sizing: border-box; min-width: var(--anchor-width);
  max-height: min(280px, var(--available-height, 280px)); overflow: auto;
  padding: 4px; border: 1px solid ${color.borderControl};
  border-radius: 8px; background: ${color.background}; color: ${color.textPrimary};
}
.zippp-account-item {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; min-height: 44px; padding: 0 8px; border-radius: 4px;
}
.zippp-account-item[data-selected] { font-weight: 700; }
.zippp-account-item[data-highlighted] { background: ${color.balanceSurface}; }
`;

export function AccountSelect({ label, value, items, disabled, onValueChange }: AccountSelectProps) {
  return (
    <div className="zippp-account-select">
      <style>{styles}</style>
      <Select
        items={items}
        value={value}
        onValueChange={(id) => { if (id !== null) onValueChange(id); }}
      >
        <SelectLabel className="zippp-account-label">{label}</SelectLabel>
        <SelectTrigger className="zippp-account-trigger" disabled={disabled}>
          <SelectValue />
          <span aria-hidden="true">⌄</span>
        </SelectTrigger>
        <SelectContent className="zippp-account-options">
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value} className="zippp-account-item">
              {item.label}
              <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
