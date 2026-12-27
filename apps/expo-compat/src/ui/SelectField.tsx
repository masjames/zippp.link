import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Check, WalletCards, X } from "lucide-react-native";
import { ZipppIcon } from "../design/ZipppIcon";
import { ui } from "./tokens";
import { idFor, type SelectFieldProps } from "./types";

const c = ui.color;

/** Native picker: a labelled control that opens a bottom sheet of radio options. */
export function SelectField({ label, value, options, onValueChange, disabled, compact, closeLabel, testID }: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen((current) => !current);
  const current = options.find((option) => option.value === value)?.label ?? value;
  return (
    <View style={[s.field, compact && s.compact]}>
      <Text style={s.label}>{label}</Text>
      <Pressable testID={idFor(label, testID)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: open, disabled }}
        disabled={disabled} onPress={toggle} style={s.control}>
        <View style={s.value}><WalletCards size={15} color={c.textSecondary} strokeWidth={1.8} aria-hidden /><Text numberOfLines={1} style={s.valueText}>{current}</Text></View>
        <ZipppIcon name="chevron-down" size={16} color={c.textSecondary} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={toggle}>
        <View style={s.root}>
          <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={toggle} style={s.backdrop} />
          <View style={s.sheet}>
            <View style={s.handle} />
            <View style={s.header}>
              <Text style={s.title}>{label}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={toggle} style={s.close}>
                <X size={20} color={c.textSecondary} strokeWidth={1.8} />
              </Pressable>
            </View>
            {options.map((option) => {
              const checked = option.value === value;
              return (
                <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked }}
                  onPress={() => { onValueChange(option.value); toggle(); }} style={[s.option, checked && s.optionSelected]}>
                  <Text style={[s.optionText, checked && s.optionTextSelected]}>{option.label}</Text>
                  {checked ? <Check size={18} color={c.textPrimary} strokeWidth={2} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  field: { width: "100%", gap: 6, marginBottom: 1 },
  compact: { width: "0%", flex: 1, minWidth: 0 },
  label: { color: c.textSecondary, fontSize: ui.font.label, lineHeight: 19, fontWeight: "600" },
  control: { width: "100%", minHeight: ui.height.select, borderColor: ui.legacy.controlLine, borderBottomWidth: 1, paddingHorizontal: 2, backgroundColor: "transparent", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  value: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 7 },
  valueText: { flex: 1, color: c.textPrimary, fontSize: 14, lineHeight: 20 },
  root: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.28)" },
  backdrop: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  sheet: { maxHeight: "75%", minHeight: 190, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 22, borderTopLeftRadius: ui.radius.sheet, borderTopRightRadius: ui.radius.sheet, backgroundColor: c.background, elevation: 12 },
  handle: { width: 36, height: 4, alignSelf: "center", marginBottom: 12, borderRadius: 2, backgroundColor: ui.legacy.controlLine },
  header: { minHeight: 42, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: ui.legacy.line, marginBottom: 4 },
  title: { color: c.textPrimary, fontSize: 16, lineHeight: 22, fontWeight: "700" },
  close: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  option: { minHeight: ui.height.option, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 3, borderBottomWidth: 1, borderBottomColor: ui.legacy.line },
  optionSelected: { backgroundColor: ui.legacy.soft },
  optionText: { color: c.textPrimary, fontSize: 14, lineHeight: 20 },
  optionTextSelected: { color: c.textPrimary, fontWeight: "600" },
});
