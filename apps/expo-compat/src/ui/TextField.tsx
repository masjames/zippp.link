import { StyleSheet, Text, TextInput, View } from "react-native";
import { ui } from "./tokens";
import { idFor, type TextFieldProps } from "./types";

const c = ui.color;

export function TextField({ label, value, onChangeText, keyboard = "text", placeholder, compact, secure, maxLength, variant = "boxed", leading, trailing, testID }: TextFieldProps) {
  const input = (
    <TextInput testID={idFor(label, testID)} accessibilityLabel={label} value={value} onChangeText={onChangeText}
      keyboardType={keyboard === "number" ? "numeric" : "default"} placeholder={placeholder} secureTextEntry={secure} maxLength={maxLength}
      placeholderTextColor={variant === "amount" ? ui.legacy.faint : undefined}
      style={variant === "amount" ? s.amountInput : variant === "underline" ? [s.underlineInput, leading || trailing ? s.adornedInput : null]
        : [s.boxedInput, { fontSize: compact ? ui.font.compactInput : ui.font.input }]} />
  );
  if (variant === "amount") return (
    <View style={s.amount}><Text style={s.amountLabel}>{label}</Text>{input}</View>
  );
  return (
    <View style={[s.field, variant === "underline" && s.underlineField, compact && s.compact]}>
      <Text style={[s.label, (compact || variant === "underline") && s.labelLoose]}>{label}</Text>
      {variant === "underline" && (leading || trailing)
        ? <View style={s.adorned}>{leading}{input}{trailing}</View>
        : input}
    </View>
  );
}

const s = StyleSheet.create({
  field: { width: "100%", gap: 5, marginBottom: 1 },
  underlineField: { gap: 3 },
  compact: { width: "0%", flex: 1, minWidth: 0, gap: 6 },
  label: { color: c.textSecondary, fontSize: ui.font.label, lineHeight: 17, fontWeight: "600" },
  labelLoose: { lineHeight: 19 },
  boxedInput: { minHeight: ui.height.input, borderColor: ui.legacy.controlLine, borderWidth: 1, borderRadius: ui.radius.control,
    color: c.textPrimary, paddingHorizontal: 11, paddingVertical: 9, backgroundColor: c.background },
  underlineInput: { minHeight: 38, paddingHorizontal: 0, paddingVertical: 5, borderBottomWidth: 1, borderColor: ui.legacy.line,
    color: c.textPrimary, backgroundColor: "transparent", fontSize: ui.font.compactInput },
  adorned: { width: "100%", minHeight: 37, borderBottomWidth: 1, borderBottomColor: ui.legacy.controlLine, flexDirection: "row", alignItems: "center", gap: 7 },
  adornedInput: { width: 0, flex: 1, minHeight: 36, paddingHorizontal: 2, paddingVertical: 3, borderBottomWidth: 0 },
  amount: { width: "100%", minHeight: 77, paddingHorizontal: 4, paddingTop: 1, paddingBottom: 8, alignItems: "center", justifyContent: "center" },
  amountLabel: { color: c.textSecondary, fontSize: ui.font.label, lineHeight: 17, fontWeight: "500", textAlign: "center" },
  amountInput: { width: "100%", minHeight: 49, paddingHorizontal: 0, paddingVertical: 0, borderBottomWidth: 1, borderBottomColor: ui.legacy.line,
    color: c.textPrimary, backgroundColor: "transparent", fontSize: 40, lineHeight: 48, fontWeight: "700", letterSpacing: -1, textAlign: "center" },
});
