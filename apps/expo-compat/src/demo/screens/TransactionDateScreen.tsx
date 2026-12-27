import { Text, View } from "react-native";
import { Button as UiButton, TextField } from "../../ui";
import { dateLabel, money, translateData } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";

export function TransactionDateScreen() {
  const { accountNameFor, finance, goBack, language, saveTransactionDate, selectedTransactionId, setTransactionDateDraft, state, t, transactionDateDraft, transactionDateError, transactionKindLabel } = useDemo();
  const transaction = state.transactions.find((item) => item.id === selectedTransactionId);
  return <View testID="transaction-date-screen" style={{ width: "100%", gap: 12 }}>
    {transaction ? <View style={styles.transactionSummary}>
      <Text style={styles.rowMeta}>{transactionKindLabel(transaction.kind)}</Text>
      <Text style={styles.overviewAmount}>{money(transaction.amount, language)}</Text>
      <Text style={styles.transactionName}>{translateData(transaction.title, language)}</Text>
      <Text style={styles.rowMeta}>{dateLabel(transaction.date, language)} · {accountNameFor(transaction.accountId)}</Text>
    </View> : <Text style={styles.body}>{t("demo.noTransaction")}</Text>}
    <Text style={styles.body}>{t("demo.transactionDateHint")}</Text>
    <TextField label={t("demo.transactionDate")} value={transactionDateDraft} onChangeText={setTransactionDateDraft} maxLength={10} testID="transaction-date-input" />
    {transactionDateError ? <Text accessibilityRole="alert" style={styles.errorText}>{t(transactionDateError === "invalid" ? "demo.transactionDateInvalid" : "demo.transactionDateSaveFailed")}</Text> : null}
    <UiButton label={t("demo.saveTransactionDate")} onPress={saveTransactionDate} disabled={finance.source !== "local" || finance.busy || finance.pending} testID="transaction-date-save" />
    <UiButton variant="secondary" label={t("demo.cancelTransactionDate")} onPress={goBack} testID="transaction-date-cancel" />
  </View>;
}
