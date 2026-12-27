import { Text, View } from "react-native";
import { demoTransactionsInPeriod } from "../../demo-api";
import { money, translateData } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";

export function SpendingScreen() {
  const { button, choice, go, language, row, setSpendingPeriod, spendingPeriod, state, t, transactionListRow } = useDemo();
  const expenses = demoTransactionsInPeriod(state.transactions, spendingPeriod, state.settings.cycleDay).filter((tx) => tx.kind === "expense");
  const total = expenses.reduce((sum, tx) => sum + tx.amount, 0);
  const categories = expenses.reduce<Record<string, number>>((sum, tx) => ({ ...sum, [tx.category]: (sum[tx.category] ?? 0) + tx.amount }), {});
  return <>
    <View style={styles.choices}>
      {choice(t("demo.todaySpend"), spendingPeriod === "today", () => setSpendingPeriod("today"))}
      {choice(t("demo.weekSpend"), spendingPeriod === "week", () => setSpendingPeriod("week"))}
    </View>
    <View>
      <Text style={styles.body}>{t("demo.spendingTotal")}</Text>
      <Text style={styles.overviewAmount}>{money(total, language)}</Text>
    </View>
    {expenses.length === 0 ? <Text style={styles.body}>{t("demo.emptySpendingPeriod")}</Text> : <>
      <View>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{t("demo.spendingCategories")}</Text>
        {Object.entries(categories).map(([category, amount]) => row(category ? translateData(category, language) : t("demo.uncategorized"), money(amount, language)))}
      </View>
      <View>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{t("demo.spendingTransactions")}</Text>
        {expenses.map(transactionListRow)}
      </View>
    </>}
    {button(t("demo.viewTransactions"), () => go("activity"), true)}
  </>;
}
