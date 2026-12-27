import { Text } from "react-native";
import { Button as UiButton } from "../../ui";
import { dateLabel, money } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";
import { CashAdjustmentReviewScreen } from "./CashAdjustmentReviewScreen";

export function CashAdjustmentReviewRouteScreen() {
  const { cancelCashAdjustment, cashAdjustmentDraft, confirmCashAdjustment, finance, language, retryCashAdjustment, reviewCashAdjustmentAgain, t } = useDemo();
  if (!cashAdjustmentDraft || cashAdjustmentDraft.countedBalance === null) return <>
    <Text style={styles.body}>{t("demo.noTransaction")}</Text>
    <UiButton variant="secondary" label={t("demo.cancelCashAdjustment")} onPress={cancelCashAdjustment} testID="cash-adjust-cancel" />
  </>;
  return <CashAdjustmentReviewScreen
    recordedBalance={cashAdjustmentDraft.expectedBalance}
    countedBalance={cashAdjustmentDraft.countedBalance}
    countDateLabel={dateLabel(cashAdjustmentDraft.countDate, language)}
    busy={finance.busy}
    pending={finance.pending}
    stale={cashAdjustmentDraft.stale}
    error={cashAdjustmentDraft.error}
    t={t}
    formatAmount={(amount) => money(amount, language)}
    onConfirm={confirmCashAdjustment}
    onCancel={cancelCashAdjustment}
    onReviewAgain={reviewCashAdjustmentAgain}
    onRetry={retryCashAdjustment}
  />;
}
