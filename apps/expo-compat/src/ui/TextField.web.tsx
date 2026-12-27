import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { ui } from "./tokens";
import { idFor, type TextFieldProps } from "./types";

const c = ui.color;
const css = `
.z-field { display: flex; flex-direction: column; gap: 5px; width: 100%; margin-bottom: 1px; }
.z-field[data-compact] { gap: 6px; flex: 1 1 0%; min-width: 0; width: auto; }
.z-field[data-variant="underline"] { gap: 3px; }
.z-field-label { color: ${c.textSecondary}; font-size: ${ui.font.label}px; line-height: 17px; font-weight: 600; }
.z-field[data-compact] .z-field-label, .z-field[data-variant="underline"] .z-field-label { line-height: 19px; }
.z-input { box-sizing: border-box; width: 100%; min-height: ${ui.height.input}px; border: 1px solid ${ui.legacy.controlLine};
  border-radius: ${ui.radius.control}px; padding: 9px 11px; background: ${c.background}; color: ${c.textPrimary}; font: inherit; font-size: ${ui.font.input}px; }
.z-field[data-compact] .z-input { font-size: ${ui.font.compactInput}px; }
.z-field[data-variant="underline"] .z-input { min-height: 38px; padding: 5px 0; border: 0; border-bottom: 1px solid ${ui.legacy.line};
  border-radius: 0; background: transparent; font-size: ${ui.font.compactInput}px; }
.z-adorned { display: flex; flex-direction: row; align-items: center; gap: 7px; width: 100%; min-height: 37px; border-bottom: 1px solid ${ui.legacy.controlLine}; }
.z-field[data-variant="underline"] .z-adorned .z-input { flex: 1 1 0%; width: 0; min-height: 36px; padding: 3px 2px; border-bottom: 0; }
.z-field[data-variant="amount"] { min-height: 77px; padding: 1px 4px 8px; align-items: center; justify-content: center; gap: 0; }
.z-field[data-variant="amount"] .z-field-label { font-weight: 500; text-align: center; }
.z-field[data-variant="amount"] .z-input { min-height: 49px; padding: 0; border: 0; border-bottom: 1px solid ${ui.legacy.line}; border-radius: 0;
  background: transparent; font-size: 40px; line-height: 48px; font-weight: 700; letter-spacing: -1px; text-align: center; }
.z-field[data-variant="amount"] .z-input::placeholder { color: ${ui.legacy.faint}; }
.z-input:focus-visible { outline: 2px solid ${c.focusRing}; outline-offset: 2px; }
`;

export function TextField({ label, value, onChangeText, keyboard = "text", placeholder, compact, secure, maxLength, variant = "boxed", leading, trailing, testID }: TextFieldProps) {
  const input = (
    <Input className="z-input" data-testid={idFor(label, testID)} value={value} onValueChange={(next: string) => onChangeText(next)}
      type={secure ? "password" : "text"} inputMode={keyboard === "number" ? "numeric" : undefined}
      placeholder={placeholder} maxLength={maxLength} />
  );
  return (
    <Field className="z-field" data-compact={compact ? "" : undefined} data-variant={variant}>
      <style>{css}</style>
      <FieldLabel className="z-field-label">{label}</FieldLabel>
      {variant === "underline" && (leading || trailing) ? <div className="z-adorned">{leading}{input}{trailing}</div> : input}
    </Field>
  );
}
