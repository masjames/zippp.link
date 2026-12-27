import { Text, View } from "react-native";
import { addDemoTransaction, demoLocalDate, isDemoReceiptDate } from "../../demo-api";
import { numericValue, translateData } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";

export function IncomeScreen() {
  const { accountId, button, choice, field, finance, formError, go, incomeAmount, incomeDate, incomeTitle, language, localMode, setAccountId, setFormError, setIncomeAmount, setIncomeDate, setIncomeTitle, setState, state, t } = useDemo();
  return <>
  {field(t("demo.amount"), incomeAmount, setIncomeAmount, "numeric")}
  {field(t("demo.description"), incomeTitle, setIncomeTitle)}
  <Text style={styles.fieldLabel}>{t("demo.account")}</Text>
  <View style={styles.choices}>{state.accounts.map((account) =>
    choice(translateData(account.name, language), accountId === account.id, () => setAccountId(account.id)))}</View>
  {field(t("demo.date"), incomeDate, setIncomeDate)}
  {formError ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.entryInvalid")}</Text> : null}
  {button(t("demo.saveIncome"), async () => {
    if (!incomeTitle.trim() || !isDemoReceiptDate(incomeDate) || !/^\d+$/.test(incomeAmount.trim()) ||
        !Number.isSafeInteger(Number(incomeAmount)) || Number(incomeAmount) <= 0) {
      setFormError(true);
      return;
    }
    const input = { title: incomeTitle, category: "Income", amount: numericValue(incomeAmount), kind: "income" as const, accountId, date: incomeDate };
    if (localMode) {
      if (!await finance.run({ type: "transaction.create", input })) return;
    } else setState((current) => addDemoTransaction(current, input));
    setIncomeTitle(""); setIncomeAmount(""); setIncomeDate(demoLocalDate()); go("home");
  })}
  <Text style={styles.rowMeta}>{t("demo.incomeFootnote")}</Text>
</>;
}
