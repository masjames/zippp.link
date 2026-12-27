import type { CSSProperties } from "react";
import { StyleSheet, View } from "react-native";
import { Button as SdkButton } from "@ui-sdk/react/button";
import { ui } from "./tokens";
import { idFor, type TapProps } from "./types";

const css = `
.z-tap { all: unset; box-sizing: border-box; display: flex; flex-direction: column; align-items: stretch; cursor: pointer; min-width: 0; }
.z-tap[data-disabled] { cursor: default; opacity: 0.6; }
.z-tap:focus-visible { outline: 2px solid ${ui.color.focusRing}; outline-offset: 2px; border-radius: ${ui.radius.control}px; }
`;
// Keys that position the control among its siblings stay on the button; the rest styles the content.
const LAYOUT = new Set(["flex", "flexGrow", "flexShrink", "flexBasis", "alignSelf", "width", "minWidth", "maxWidth",
  "margin", "marginTop", "marginBottom", "marginLeft", "marginRight", "marginHorizontal", "marginVertical",
  "position", "top", "left", "right", "bottom", "zIndex"]);
const UNITLESS = new Set(["flexGrow", "flexShrink", "zIndex"]);
const px = (key: string, value: unknown) => typeof value === "number" && !UNITLESS.has(key) ? `${value}px` : value;

function split(style: TapProps["style"]) {
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(StyleSheet.flatten(style) ?? {})) {
    if (!LAYOUT.has(key)) { inner[key] = value; continue; }
    if (key === "flex" && typeof value === "number") Object.assign(outer, { flexGrow: value, flexShrink: 1, flexBasis: "0%" });
    else if (key === "marginHorizontal") Object.assign(outer, { marginLeft: px(key, value), marginRight: px(key, value) });
    else if (key === "marginVertical") Object.assign(outer, { marginTop: px(key, value), marginBottom: px(key, value) });
    else outer[key] = px(key, value);
  }
  return { outer: outer as CSSProperties, inner };
}

/** Web: a UI SDK Button (agent-readable) around the same React Native content. */
export function Tap({ label, onPress, children, style, selected, expanded, disabled, testID }: TapProps) {
  const { outer, inner } = split(style);
  return (
    <>
      <style>{css}</style>
      <SdkButton className="z-tap" aria-label={label} aria-current={selected ? "true" : undefined} aria-expanded={expanded}
        data-testid={idFor(label, testID)} disabled={disabled} style={outer} onClick={onPress ? () => onPress() : undefined}>
        <View style={[inner, fill.content]}>{children}</View>
      </SdkButton>
    </>
  );
}
const fill = StyleSheet.create({ content: { flexGrow: 1, alignSelf: "stretch" } });
