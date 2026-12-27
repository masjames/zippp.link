import { Text, View } from "react-native";
import { Button as UiButton } from "../../ui";
import { dateLabel, money, translateData } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";

export function TransactionScreen() {
  const { accountNameFor, button, choice, confirmUndo, expenseAccounts, field, finance, formError, go, language, openTransactionDate, row, saveTransaction, selectedTransactionId, setConfirmUndo, setTransactionAccountId, setTransactionAmount, setTransactionCategory, setTransactionTitle, state, t, transactionAccountId, transactionAmount, transactionCategory, transactionKindLabel, transactionTitle, undoTransaction } = useDemo();
  const transaction = state.transactions.find((item) => item.id === selectedTransactionId);
  if (!transaction) {
    return <>{row(t("demo.noTransaction"), t("demo.transactionUnavailable"))}{button(t("demo.viewTransactions"), () => go("activity"))}</>;
  }
  return <>
    {transaction.kind === "transfer" ? <>
      {row(t("demo.transferFrom"), accountNameFor(transaction.accountId))}
      {row(t("demo.transferTo"), accountNameFor(transaction.toAccountId))}
      {row(t("demo.amount"), money(transaction.amount, language))}
    </> : <>
      <View style={styles.transactionSummary}>
        <Text style={styles.rowMeta}>{transactionKindLabel(transaction.kind)}</Text>
        <Text style={styles.overviewAmount}>{money(transaction.amount, language)}</Text>
        <Text style={styles.transactionName}>{translateData(transaction.title, language)}</Text>
        <Text style={styles.rowMeta}>{dateLabel(transaction.date, language)} · {accountNameFor(transaction.accountId)}</Text>
      </View>
      {field(t("demo.amount"), transactionAmount, setTransactionAmount, "numeric")}
      {field(t("demo.description"), transactionTitle, setTransactionTitle)}
      {field(t("demo.category"), transactionCategory, setTransactionCategory)}
      <Text style={styles.fieldLabel}>{t("demo.account")}</Text>
      <View style={styles.choices}>{expenseAccounts.map((account) =>
        choice(account.label, transactionAccountId === account.value, () => setTransactionAccountId(account.value), account.value))}</View>
      {formError ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.entryInvalid")}</Text> : null}
      {button(t("demo.saveChanges"), () => saveTransaction(transaction))}
      {finance.source === "local" && transaction.kind === "expense" && !transaction.receiptId && !transaction.statementKey && !transaction.billId && !transaction.nextBillId ? (
        <UiButton variant="secondary" label={t("demo.editTransactionDate")} onPress={() => openTransactionDate(transaction)} testID="transaction-edit-date" />
      ) : null}
    </>}
    {confirmUndo ? <>
      <Text accessibilityLiveRegion="polite" style={styles.body}>{t("demo.undoTransactionPrompt")}</Text>
      {button(t("demo.confirmUndoTransaction"), () => undoTransaction(transaction))}
      {button(t("demo.keepTransaction"), () => setConfirmUndo(false), true)}
    </> : button(t("demo.undoTransaction"), () => setConfirmUndo(true), true)}
  </>;
}
