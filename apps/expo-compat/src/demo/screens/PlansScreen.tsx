import { Tap } from "../../ui";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { zipppTheme } from "../../../tamagui.config";
import { dateLabel, money, translateData } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";
import { demoLocalDate } from "../../demo-api";

export function PlansScreen() {
  const { accountId, amountTotal, billToPay, cashflowForecast, button, choice, cycleInput, expenseAccounts, field, finance, formError, go, incomeTotal, language, localMode, markBillPaid, openBill, paymentAccountId, row, saveCycleDay, setBillToPay, setCycleInput, setPaymentAccountId, showOtherUpcoming, setShowOtherUpcoming, state, t } = useDemo();
  const upcoming = state.bills.filter((bill) => !bill.paid);
  const todayISO = demoLocalDate();
  const [billAmountPrefix, billAmountSuffix] = t("demo.v11Money.forecastBills").split("{amount}");
  const dueDateLabel = (date: string) => t("demo.v11DueOn").replace("{date}", dateLabel(date, language));
  return <>
    <View style={forecastStyles.group} testID="cashflow-forecast">
      {cashflowForecast.available ? <>
        <View style={forecastStyles.hero} testID="cashflow-hero">
          <View style={forecastStyles.illustration} pointerEvents="none" aria-hidden>
            <Svg viewBox="0 0 144 96" width={144} height={96}>
              <Path d="M8.4 69.6q22.8-10.8 45.6-1.2 22.8 9.6 44.4 0 15.6-6 37.2-1.2v13.2q-25.2-4.8-43.2 1.2-18 6-44.4-2.4-18-6-39.6 2.4z" fill="#9FC8AE" />
              <Path d="M14.4 57.6q55.2-58.8 116.4-4.8l-4.8 8.4q-55.2-49.2-105.6 4.8z" fill="#4A8865" />
              <Path d="M24 48h4.8v21.6h-4.8zM112.8 42h4.8v27.6h-4.8zM46.8 30h3.6v16.8h-3.6zM91.2 26.4h3.6v16.8h-3.6z" fill="#506545" />
              <Path d="M14.4 42q57.6-51.6 115.2-4.8v4.8q-58.8-45.6-115.2 4.8z" fill="#71865C" />
            </Svg>
          </View>
          <Text style={forecastStyles.label}>{t("demo.v11ForecastUntil").replace("{date}", dateLabel(cashflowForecast.nextCycleISO, language))}</Text>
          <Text style={forecastStyles.amount} testID="cashflow-estimate-value">{money(cashflowForecast.remaining, language)}</Text>
          <Text style={forecastStyles.breakdown}>{t("demo.v11Money.forecastWallets").replace("{amount}", money(cashflowForecast.spendable, language))}</Text>
          <Text style={forecastStyles.breakdown}>{billAmountPrefix}<Text testID="forecast-included-bills">{money(cashflowForecast.obligations, language)}</Text>{billAmountSuffix}</Text>
        </View>
        <Text style={styles.sectionTitle}>{t("demo.includedBills")}</Text>
        {cashflowForecast.includedBills.length ? cashflowForecast.includedBills.map((bill) => <View key={bill.id}>
          <View style={styles.forecastBill} testID={`forecast-bill-${bill.id}`}>
            <Tap label={`${translateData(bill.title, language)}, ${dueDateLabel(bill.date)}, ${money(bill.amount, language)}`} style={styles.paymentOpen} onPress={() => openBill(bill)} testID={`bill-${bill.id}`}>
              <View style={styles.paymentInfo}><Text style={styles.rowTitle}>{translateData(bill.title, language)}</Text><Text style={styles.rowMeta}>{dueDateLabel(bill.date)}{bill.date < todayISO ? ` · ${t("demo.overdue")}` : ""}</Text></View>
              <Text style={styles.paymentAmount}>{money(bill.amount, language)}</Text>
            </Tap>
            <Tap label={t("demo.markPaid")} disabled={localMode && (finance.busy || finance.pending)} onPress={() => { setPaymentAccountId(accountId); setBillToPay((current) => current === bill.id ? null : bill.id); }} style={styles.markPaid} testID={`pay-${bill.id}`} expanded={billToPay === bill.id}><Text style={styles.markPaidText}>{t("demo.markPaid")}</Text></Tap>
          </View>
          {billToPay === bill.id ? <><Text style={styles.body}>{t("demo.recordBillPayment")}</Text><Text style={styles.fieldLabel}>{t("demo.account")}</Text><View style={styles.choices}>{expenseAccounts.map((account) => choice(account.label, paymentAccountId === account.value, () => setPaymentAccountId(account.value), account.value))}</View>{button(t("demo.confirmBillPayment"), () => markBillPaid(bill))}</> : null}
        </View>) : <Text style={styles.body}>{t("demo.noIncludedBills")}</Text>}
      </> : <View style={forecastStyles.hero}><Text testID="cashflow-forecast-unavailable" style={forecastStyles.label}>{t("demo.forecastUnavailable")}</Text></View>}
    </View>
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{t("demo.upcoming")}</Text>
      <Tap label={t("demo.addPayment")} onPress={() => openBill()} style={styles.sectionButton}><Text style={styles.sectionButtonText}>{t("demo.addPayment")}</Text></Tap>
    </View>
    {upcoming.length ? row(t("demo.upcomingTotal"), money(upcoming.reduce((sum, bill) => sum + bill.amount, 0), language))
      : <Text style={styles.body}>{t("demo.emptyUpcoming")}</Text>}
    {upcoming.some((bill) => !cashflowForecast.available || !cashflowForecast.includedBills.some((included) => included.id === bill.id)) ? <>
      <Tap label={t("demo.otherUpcoming")} onPress={() => setShowOtherUpcoming((visible) => !visible)} style={styles.moneyLink} expanded={showOtherUpcoming}>
        <Text style={styles.sectionButtonText}>{t("demo.otherUpcoming")} ({upcoming.filter((bill) => !cashflowForecast.available || !cashflowForecast.includedBills.some((included) => included.id === bill.id)).length})</Text>
      </Tap>
      {showOtherUpcoming ? upcoming.filter((bill) => !cashflowForecast.available || !cashflowForecast.includedBills.some((included) => included.id === bill.id)).map((bill) => (
        <View key={bill.id}>
          <View style={styles.paymentRow}>
            <Tap label={`${translateData(bill.title, language)}, ${dueDateLabel(bill.date)}, ${money(bill.amount, language)}`} style={styles.paymentOpen} onPress={() => openBill(bill)} testID={`bill-${bill.id}`}>
              <View style={styles.paymentInfo}><Text style={styles.rowTitle}>{translateData(bill.title, language)}</Text><Text style={styles.muted}>{dueDateLabel(bill.date)}</Text></View>
              <Text style={styles.paymentAmount}>{money(bill.amount, language)}</Text>
            </Tap>
            <Tap label={t("demo.markPaid")} disabled={localMode && (finance.busy || finance.pending)} onPress={() => { setPaymentAccountId(accountId); setBillToPay((current) => current === bill.id ? null : bill.id); }} style={styles.markPaid} testID={`pay-${bill.id}`} expanded={billToPay === bill.id}><Text style={styles.markPaidText}>{t("demo.markPaid")}</Text></Tap>
          </View>
          {billToPay === bill.id ? <>{row(t("demo.recordBillPayment"), t("demo.account"))}<View style={styles.choices}>{expenseAccounts.map((account) => choice(account.label, paymentAccountId === account.value, () => setPaymentAccountId(account.value), account.value))}</View>{button(t("demo.confirmBillPayment"), () => markBillPaid(bill))}</> : null}
        </View>
      )) : null}
    </> : null}
    <View style={styles.cycleCard}>
      <Text style={styles.cycleValue}>{t("demo.cycleStart")} {state.settings.cycleDay}</Text>
      {field(t("demo.cycleStart"), cycleInput, setCycleInput, "numeric")}
      {formError ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.cycleInvalid")}</Text> : null}
      {button(t("demo.saveCycle"), saveCycleDay, true)}
    </View>
    <View style={styles.savingsNudge}>
      <Text style={styles.sectionTitle}>{t("demo.putSomethingAside")}</Text>
      <Text style={styles.body}>{t("demo.transferExplainer")}</Text>
      {button(t("demo.goal"), () => go("goal"), true)}
    </View>
    <View style={styles.cashMetrics}>
      <View style={styles.cashMetric}><Text style={styles.cashMetricLabel}>{t("demo.moneyIn")}</Text><Text style={styles.cashMetricValue}>{money(incomeTotal, language)}</Text></View>
      <View style={styles.cashMetric}><Text style={styles.cashMetricLabel}>{t("demo.moneyOut")}</Text><Text style={styles.cashMetricValue}>{money(amountTotal, language)}</Text></View>
    </View>
  </>;
}

const forecastStyles = StyleSheet.create({
  group: { gap: 10 },
  hero: { position: "relative", overflow: "hidden", backgroundColor: "#F7E5D9", borderRadius: 22, paddingHorizontal: 16, paddingVertical: 13, gap: 2 },
  illustration: { position: "absolute", bottom: -4, right: 4, opacity: 0.28 },
  label: { color: zipppTheme.textPrimary, fontSize: 16, lineHeight: 22, fontWeight: "700" },
  amount: { color: zipppTheme.textPrimary, fontSize: 28, lineHeight: 36, fontWeight: "800", letterSpacing: -0.55, fontVariant: ["tabular-nums"] },
  breakdown: { color: zipppTheme.textSecondary, fontSize: 13, lineHeight: 18, fontWeight: "600" },
});
