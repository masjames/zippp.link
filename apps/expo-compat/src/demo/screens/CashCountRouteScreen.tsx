import { Text } from "react-native";
import { Button as UiButton } from "../../ui";
import { dateLabel, money } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";
import { CashCountScreen } from "./CashCountScreen";

export function CashCountRouteScreen() {
  const { cashAdjustmentDraft, cancelCashAdjustment, finance, language, reviewCashAdjustment, setCashCountedAmount, t } = useDemo();
  if (!cashAdjustmentDraft) return <>
    <Text style={styles.body}>{t("demo.noTransaction")}</Text>
    <UiButton variant="secondary" label={t("demo.cancelCashAdjustment")} onPress={cancelCashAdjustment} testID="cash-adjust-cancel" />
  </>;
  return <CashCountScreen
    amount={cashAdjustmentDraft.countedAmount}
    recordedBalance={cashAdjustmentDraft.expectedBalance}
    countDateLabel={dateLabel(cashAdjustmentDraft.countDate, language)}
    error={cashAdjustmentDraft.error}
    busy={finance.busy || finance.pending}
    t={t}
    formatAmount={(amount) => money(amount, language)}
    onChangeAmount={setCashCountedAmount}
    onReview={reviewCashAdjustment}
    onCancel={cancelCashAdjustment}
  />;
}
