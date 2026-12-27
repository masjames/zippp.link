import { Pressable, StyleSheet, Text, View } from "react-native";
import { ui } from "./tokens";
import { idFor, type ChipGroupProps } from "./types";

const c = ui.color;

/** Native: a labelled row of radio chips, three per line. */
export function ChipGroup({ label, value, options, onValueChange, testID }: ChipGroupProps) {
  const id = idFor(label, testID);
  return (
    <View style={s.section}>
      <Text style={s.label}>{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} testID={id} style={s.chips}>
        {options.map(({ value: option, label: text, icon: Icon }) => {
          const checked = option === value;
          return (
            <Pressable key={option} testID={`${id}-${option.toLowerCase()}`} accessibilityRole="radio" accessibilityLabel={text}
              accessibilityState={{ checked }} onPress={() => onValueChange(option)} style={[s.chip, checked && s.chipSelected]}>
              {Icon ? <Icon size={15} color={checked ? c.background : c.textSecondary} strokeWidth={1.8} /> : null}
              <Text style={[s.text, checked && s.textSelected]}>{text}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  section: { width: "100%", gap: 7 },
  label: { color: c.textSecondary, fontSize: ui.font.label, lineHeight: 19, fontWeight: "600" },
  chips: { width: "100%", flexDirection: "row", flexWrap: "wrap", gap: 7 },
  chip: { width: "31%", minHeight: 41, marginBottom: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5,
    borderWidth: 1, borderColor: "transparent", borderRadius: ui.radius.large, backgroundColor: ui.legacy.sageWash, paddingHorizontal: 4, paddingVertical: 7 },
  chipSelected: { borderColor: c.textPrimary, backgroundColor: c.textPrimary },
  text: { color: c.textPrimary, fontSize: 11, lineHeight: 15 },
  textSelected: { color: c.background, fontWeight: "600" },
});
