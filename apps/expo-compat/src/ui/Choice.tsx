import { Pressable, Text } from "react-native";
import { ui } from "./tokens";
import { idFor, type ChoiceProps } from "./types";

export function Choice({ label, selected, onPress, testID }: ChoiceProps) {
  return (
    <Pressable testID={idFor(label, testID)} accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={{ borderWidth: 1, borderRadius: ui.radius.control, paddingHorizontal: 10, paddingVertical: 8,
        borderColor: selected ? ui.legacy.faint : ui.legacy.controlLine, backgroundColor: selected ? ui.legacy.sageWash : ui.color.background }}>
      <Text style={{ color: ui.color.textPrimary, fontSize: ui.font.choice, lineHeight: 16, fontWeight: selected ? "600" : "400" }}>{label}</Text>
    </Pressable>
  );
}
