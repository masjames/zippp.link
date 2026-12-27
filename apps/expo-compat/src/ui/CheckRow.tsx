import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check } from "lucide-react-native";
import { ui } from "./tokens";
import { idFor, type CheckRowProps } from "./types";

const c = ui.color;

/** Native: a checkbox row. The accessible name is the label and detail together. */
export function CheckRow({ label, detail, checked, onChange, disabled, testID }: CheckRowProps) {
  return (
    <Pressable testID={idFor(label, testID)} accessibilityRole="checkbox" accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityState={{ checked, disabled }} disabled={disabled} onPress={() => onChange(!checked)} style={[s.row, checked && s.checked]}>
      <View style={[s.box, checked && s.boxChecked]}>{checked ? <Check size={14} color={c.background} strokeWidth={2.4} /> : null}</View>
      <View style={s.text}>
        <Text style={s.label}>{label}</Text>
        {detail ? <Text style={s.detail}>{detail}</Text> : null}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderWidth: 1, borderRadius: 10, borderColor: c.borderDecorative },
  checked: { borderColor: c.actionBackground, backgroundColor: c.surface },
  box: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: c.borderControl, alignItems: "center", justifyContent: "center" },
  boxChecked: { borderColor: c.textPrimary, backgroundColor: c.textPrimary },
  text: { flex: 1, minWidth: 0, gap: 2 },
  label: { color: c.textPrimary, fontSize: 14, fontWeight: "600" },
  detail: { color: c.textSecondary, fontSize: 13, lineHeight: 19 },
});
