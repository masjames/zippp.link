import { StyleSheet } from "react-native";
import { zipppColors, zipppTheme } from "../../tamagui.config";

export const spendingPeriodStyles = StyleSheet.create({
  screen: { width: "100%", gap: 10, paddingBottom: 12 },
  modeGroup: { width: "100%", flexDirection: "row", gap: 4, padding: 4, borderRadius: 16, backgroundColor: zipppColors.soft },
  modeOption: { flex: 1, minWidth: 0, minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 5, borderRadius: 12 },
  modeOptionSelected: { backgroundColor: zipppTheme.actionBackground },
  modeText: { color: zipppTheme.textPrimary, fontSize: 14, lineHeight: 18, fontWeight: "700", textAlign: "center" },
  modeTextSelected: { color: zipppTheme.background },
  periodRow: { width: "100%", minHeight: 57, flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: zipppColors.line },
  periodCopy: { flex: 1, minWidth: 0, gap: 2 },
  periodTitle: { color: zipppTheme.textPrimary, fontSize: 15, lineHeight: 20, fontWeight: "600" },
  periodRange: { color: zipppTheme.textSecondary, fontSize: 13, lineHeight: 18, fontWeight: "600" },
  periodStatus: { maxWidth: "38%", color: zipppColors.sageInk, fontSize: 13, lineHeight: 18, fontWeight: "700", textAlign: "right" },
  explanation: { color: zipppTheme.textSecondary, fontSize: 14, lineHeight: 20, paddingTop: 2 },
  paydayButton: { width: "100%", minHeight: 48, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, borderRadius: 15, backgroundColor: zipppColors.sageWash },
  paydayButtonText: { color: zipppTheme.textPrimary, fontSize: 15, lineHeight: 20, fontWeight: "700", textAlign: "center" },
  cancelButton: { width: "100%", minHeight: 48, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, borderRadius: 15, backgroundColor: zipppColors.sageWash },
  cancelText: { color: zipppTheme.textPrimary, fontSize: 15, lineHeight: 20, fontWeight: "700", textAlign: "center" },
  unavailable: { color: zipppTheme.warningText, fontSize: 13, lineHeight: 19 },
});
