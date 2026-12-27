import { Pressable } from "react-native";
import { idFor, type TapProps } from "./types";

/** Native: a Pressable whose accessible name is `label`. Visual design comes from `style`. */
export function Tap({ label, onPress, children, style, selected, expanded, disabled, hitSlop, testID }: TapProps) {
  return (
    <Pressable testID={idFor(label, testID)} accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ selected, expanded, disabled }} disabled={disabled} hitSlop={hitSlop}
      onPress={onPress ? () => { void onPress(); } : undefined} style={style}>
      {children}
    </Pressable>
  );
}
