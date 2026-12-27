import { StyleSheet, Text, View } from "react-native";
import { Button as UiButton } from "../../ui";
import { styles } from "../styles";
import { zipppColors, zipppTheme } from "../../../tamagui.config";

export type CashAdjustmentReviewScreenProps = {
  recordedBalance: number;
  countedBalance: number;
  countDateLabel: string;
  busy: boolean;
  pending: boolean;
  stale: boolean;
  error: boolean;
  t: (key: string) => string;
  formatAmount: (amount: number) => string;
  onConfirm: () => void;
  onCancel: () => void;
  onReviewAgain: () => void;
  onRetry: () => void | Promise<unknown>;
};

/** Presentational only. The parent must retain the exact recordedBalance captured for this review. */
export function CashAdjustmentReviewScreen({ recordedBalance, countedBalance, countDateLabel, busy, pending, stale, error, t, formatAmount, onConfirm, onCancel, onReviewAgain, onRetry }: CashAdjustmentReviewScreenProps) {
  const delta = countedBalance - recordedBalance;
  const deltaLabel = delta === 0 ? formatAmount(0) : `${delta < 0 ? "−" : "+"}${formatAmount(Math.abs(delta))}`;
  return <View testID="cash-adjust-compare-screen" style={cashStyles.container}>
    <Text style={styles.body}>{t("demo.cashCountPrompt").replace("{date}", countDateLabel)}</Text>
    <View style={cashStyles.list}>
      <AmountRow testID="cash-adjust-recorded-balance" label={t("demo.cashRecorded")} value={formatAmount(recordedBalance)} />
      <AmountRow testID="cash-adjust-counted-balance" label={t("demo.cashCounted")} value={formatAmount(countedBalance)} />
      <AmountRow testID="cash-adjust-delta" label={t("demo.cashDifference")} value={deltaLabel} />
    </View>
    <View testID="cash-adjust-new-balance" style={cashStyles.newBalance}>
      <Text style={styles.rowMeta}>{t("demo.cashNewBalance")}</Text>
      <Text style={styles.overviewAmount}>{formatAmount(countedBalance)}</Text>
    </View>
    <Text style={styles.body}>{t("demo.cashAdjustmentNote")}</Text>
    {delta === 0 ? <Text accessibilityRole="status" style={styles.body}>{t("demo.cashNoDifference")}</Text> : null}
    {stale ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.cashStaleConflict")}</Text> : null}
    {error && !stale ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.cashAdjustmentSaveFailed")}</Text> : null}
    {stale ? <UiButton variant="secondary" label={t("demo.cashReviewAgain")} onPress={onReviewAgain} disabled={busy || pending} testID="cash-adjust-review-again" /> : null}
    {pending ? <UiButton variant="secondary" label={t("demo.localRetry")} onPress={onRetry} disabled={busy} testID="cash-adjust-retry" /> : null}
    {delta !== 0 ? <UiButton label={t("demo.confirmCashAdjustment")} onPress={onConfirm} disabled={busy || pending || stale} testID="cash-adjust-confirm" /> : null}
    <UiButton variant="secondary" label={t("demo.cancelCashAdjustment")} onPress={onCancel} disabled={busy || pending} testID="cash-adjust-cancel" />
  </View>;
}

function AmountRow({ label, value, testID }: { label: string; value: string; testID: string }) {
  return <View style={cashStyles.row} testID={testID}>
    <Text style={cashStyles.rowLabel}>{label}</Text>
    <Text style={cashStyles.rowValue}>{value}</Text>
  </View>;
}

const cashStyles = StyleSheet.create({
  container: { width: "100%", gap: 12 },
  list: { width: "100%" },
  row: { width: "100%", minHeight: 57, paddingVertical: 9, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, borderBottomWidth: 1, borderBottomColor: zipppTheme.borderDecorative },
  rowLabel: { flex: 1, minWidth: 0, color: zipppTheme.textPrimary, fontSize: 15, lineHeight: 20, fontWeight: "600" },
  rowValue: { color: zipppTheme.textPrimary, fontSize: 16, lineHeight: 22, fontWeight: "700", fontVariant: ["tabular-nums"] },
  newBalance: { width: "100%", gap: 3, padding: 14, borderRadius: 18, backgroundColor: zipppColors.sageWash },
});
