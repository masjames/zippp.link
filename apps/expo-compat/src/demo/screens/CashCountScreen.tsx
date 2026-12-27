import { Text, View } from "react-native";
import { Button as UiButton, TextField } from "../../ui";
import { styles } from "../styles";
import { zipppTheme } from "../../../tamagui.config";

export type CashCountScreenProps = {
  amount: string;
  recordedBalance: number;
  countDateLabel: string;
  error: boolean;
  busy: boolean;
  t: (key: string) => string;
  formatAmount: (amount: number) => string;
  onChangeAmount: (value: string) => void;
  onReview: () => void;
  onCancel: () => void;
};

/** Presentational count form; the route owner retains the snapshot balance and handles transitions. */
export function CashCountScreen({ amount, recordedBalance, countDateLabel, error, busy, t, formatAmount, onChangeAmount, onReview, onCancel }: CashCountScreenProps) {
  return <View testID="cash-adjust-screen" style={cashStyles.container}>
    <Text style={styles.body}>{t("demo.cashCountPrompt").replace("{date}", countDateLabel)}</Text>
    <View style={cashStyles.inputCard}>
      <TextField label={t("demo.cashCounted")} value={amount} onChangeText={onChangeAmount} keyboard="number" testID="cash-adjust-count-input" />
      <Text testID="cash-adjust-recorded-balance" style={cashStyles.recorded}>{t("demo.cashRecordedHint").replace("{amount}", formatAmount(recordedBalance))}</Text>
    </View>
    {error ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.cashCountInvalid")}</Text> : null}
    <UiButton label={t("demo.cashReviewAdjustment")} onPress={onReview} disabled={busy} testID="cash-adjust-review" />
    <UiButton variant="secondary" label={t("demo.cancelCashAdjustment")} onPress={onCancel} disabled={busy} testID="cash-adjust-cancel" />
  </View>;
}

const cashStyles = {
  container: { width: "100%" as const, gap: 12 },
  inputCard: { width: "100%" as const, gap: 9, padding: 16, borderWidth: 1, borderColor: zipppTheme.borderDecorative, borderRadius: 20, backgroundColor: zipppTheme.background },
  recorded: { color: zipppTheme.textSecondary, fontSize: 13, lineHeight: 19, fontWeight: "600" as const },
};
