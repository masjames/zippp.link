import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { Check } from "lucide-react-native";
import { ui } from "./tokens";
import { idFor, type CheckRowProps } from "./types";

const c = ui.color;
const css = `
.z-check { all: unset; box-sizing: border-box; width: 100%; min-height: 44px; display: flex; flex-direction: row; align-items: center; gap: 10px;
  padding: 12px; border: 1px solid ${c.borderDecorative}; border-radius: 10px; cursor: pointer; }
.z-check[data-checked] { border-color: ${c.actionBackground}; background: ${c.surface}; }
.z-check[data-disabled] { cursor: default; opacity: 0.6; }
.z-check:focus-visible { outline: 2px solid ${c.focusRing}; outline-offset: 2px; }
.z-check-box { flex: none; width: 20px; height: 20px; box-sizing: border-box; border-radius: 5px; border: 1.5px solid ${c.borderControl};
  display: flex; align-items: center; justify-content: center; color: ${c.background}; font-size: 13px; font-weight: 700; }
.z-check[data-checked] .z-check-box { border-color: ${c.textPrimary}; background: ${c.textPrimary}; }
.z-check-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; text-align: left; }
.z-check-label { color: ${c.textPrimary}; font-size: 14px; font-weight: 600; }
.z-check-detail { color: ${c.textSecondary}; font-size: 13px; line-height: 19px; }
`;

/** Web: a UI SDK checkbox (agent-readable) holding the row's text. */
export function CheckRow({ label, detail, checked, onChange, disabled, testID }: CheckRowProps) {
  return (
    <>
      <style>{css}</style>
      <Checkbox className="z-check" data-testid={idFor(label, testID)} aria-label={detail ? `${label}, ${detail}` : label}
        checked={checked} disabled={disabled} onCheckedChange={(next: boolean | "indeterminate") => onChange(next === true)}>
        <span className="z-check-box"><CheckboxIndicator><Check size={14} color={c.background} strokeWidth={2.4} /></CheckboxIndicator></span>
        <span className="z-check-text"><span className="z-check-label">{label}</span>{detail ? <span className="z-check-detail">{detail}</span> : null}</span>
      </Checkbox>
    </>
  );
}
