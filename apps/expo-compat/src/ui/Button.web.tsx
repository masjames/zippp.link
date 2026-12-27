import { Button as SdkButton } from "@ui-sdk/react/button";
import { ui } from "./tokens";
import { idFor, type ButtonProps } from "./types";

const c = ui.color;
const css = `
.z-btn { box-sizing: border-box; width: 100%; height: ${ui.height.button}px; border: 1px solid ${c.actionBackground};
  border-radius: ${ui.radius.control}px; padding: 0 12px; background: ${c.actionBackground}; color: ${c.actionForeground};
  font: inherit; font-size: ${ui.font.button}px; font-weight: 600; line-height: 18px; cursor: pointer; }
.z-btn[data-variant="secondary"] { background: ${c.background}; color: ${c.textPrimary}; border-color: ${c.borderControl}; }
.z-btn[data-size="large"] { height: ${ui.height.buttonLarge}px; border-radius: ${ui.radius.large}px; }
.z-btn:active { background: ${c.actionPressed}; }
.z-btn[data-variant="secondary"]:active { background: ${c.surface}; }
.z-btn[data-disabled], .z-btn[data-pending] { background: ${c.surface}; color: ${c.textSecondary}; border-color: ${c.borderControl}; cursor: default; }
.z-btn:focus-visible { outline: 2px solid ${c.focusRing}; outline-offset: 2px; }
`;

export function Button({ label, onPress, variant = "primary", size = "default", disabled, testID }: ButtonProps) {
  return (
    <>
      <style>{css}</style>
      <SdkButton className="z-btn" data-variant={variant} data-size={size} data-testid={idFor(label, testID)}
        disabled={disabled} onClick={onPress ? () => onPress() : undefined}>
        {label}
      </SdkButton>
    </>
  );
}
