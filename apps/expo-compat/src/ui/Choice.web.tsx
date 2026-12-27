import { Toggle } from "@ui-sdk/react/toggle";
import { ui } from "./tokens";
import { idFor, type ChoiceProps } from "./types";

const c = ui.color;
const css = `
.z-choice { border: 1px solid ${ui.legacy.controlLine}; border-radius: ${ui.radius.control}px; padding: 8px 10px; background: ${c.background};
  color: ${c.textPrimary}; font: inherit; font-size: ${ui.font.choice}px; line-height: 16px; cursor: pointer; }
.z-choice[data-pressed] { border-color: ${ui.legacy.faint}; background: ${ui.legacy.sageWash}; font-weight: 600; }
.z-choice:focus-visible { outline: 2px solid ${c.focusRing}; outline-offset: 2px; }
`;

export function Choice({ label, selected, onPress, testID }: ChoiceProps) {
  return (
    <>
      <style>{css}</style>
      <Toggle className="z-choice" data-testid={idFor(label, testID)} pressed={selected}
        onPressedChange={() => onPress()}>{label}</Toggle>
    </>
  );
}
