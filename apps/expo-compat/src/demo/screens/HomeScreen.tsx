import { Eye, EyeOff, ReceiptText, Wifi, Zap, ChevronRight } from "lucide-react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { Text, View } from "react-native";
import { Tap } from "../../ui";
import { ZipppBrand } from "../../design/ZipppBrand";
import { zipppTheme } from "../../../tamagui.config";
import { demoLocalDate } from "../../demo-api";
import { dateLabel, homeTransactionAppearance, money, translateData } from "../model";
import { todayV11Styles as styles } from "../today-v11.styles";
import { useDemo } from "../store";

function billIcon(title: string) {
  const normalized = title.toLowerCase();
  if (normalized.includes("electric") || normalized.includes("power") || normalized.includes("listrik")) {
    return { Icon: Zap, background: zipppTheme.warningBackground, foreground: zipppTheme.warningText };
  }
  if (normalized.includes("internet") || normalized.includes("wifi")) {
    return { Icon: Wifi, background: zipppTheme.infoBackground, foreground: zipppTheme.infoText };
  }
  return { Icon: ReceiptText, background: zipppTheme.surface, foreground: zipppTheme.textSecondary };
}

function MorningLandscape({ label }: { label: string }) {
  return (
    <View style={styles.morningArt} pointerEvents="none" accessible={false}>
      <Svg width="100%" height={145} viewBox="0 0 354 145" preserveAspectRatio="none">
        <Path d="M0 0h354v85q-66 27-130 6-64-21-144 8-45 11-80 3z" fill="#F1D4C2" />
        <Circle cx="260" cy="55" r="42" fill="#CE714A" />
        <Circle cx="246" cy="46" r="2.5" fill="#1F3529" />
        <Circle cx="266" cy="45" r="2.5" fill="#1F3529" />
        <Path d="M249 54q7 6 14-2-4 13-14 2z" fill="#1F3529" />
        <Path d="M0 92q40-35 92-12 52 23 100 4 58-37 111-14 33 13 51-1v70h-354z" fill="#C3CCB6" />
        <Path d="M0 100q48 16 101-1 73-30 138 5 50 22 115-5v40h-354z" fill="#75A889" />
        <Path d="M0 116q47-24 111 3 59 27 137 2 60-21 106-3v27h-354z" fill="#FAE9DF" />
      </Svg>
      <View style={styles.brand}><ZipppBrand label={label} /></View>
    </View>
  );
}

export function HomeScreen() {
  const {
    cashflowForecast, go, language, openBill, pendingReceiptCount, recentExpenses, selectTransaction,
    setShowBalanceAmount, setShowWeekAmount, showBalanceAmount, showWeekAmount,
    state, t, todayTotal, weekTotal,
  } = useDemo();
  const todayISO = demoLocalDate();
  const includedBills = cashflowForecast.available ? cashflowForecast.includedBills.slice(0, 2) : [];
  const forecastDate = cashflowForecast.available ? dateLabel(cashflowForecast.nextCycleISO, language) : "";
  const forecastLabel = cashflowForecast.available
    ? t("demo.v11ForecastUntil").replace("{date}", forecastDate)
    : t("demo.forecastUnavailable");
  const forecastAmount = cashflowForecast.available
    ? showBalanceAmount ? money(cashflowForecast.remaining, language) : "•••••"
    : null;
  const walletAmount = cashflowForecast.available
    ? showBalanceAmount ? money(cashflowForecast.spendable, language) : "•••••"
    : "";

  const receiptsLabel = t(pendingReceiptCount === 1 ? "demo.v11PendingReceipt" : "demo.v11PendingReceipts")
    .replace("{count}", String(pendingReceiptCount));

  return (
    <View style={styles.screen}>
      <View style={styles.forecastCard} testID="today-forecast">
        <MorningLandscape label={t("demo.brand")} />
        <View style={styles.spentBlock}>
          <Text style={styles.spentLabel}>{t("demo.todaySpend")}</Text>
          <Text testID="today-spend" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.spentAmount}>
            {money(todayTotal, language)}
          </Text>
        </View>
        <View style={styles.forecastLine}>
          {cashflowForecast.available ? (
            <Tap
              label={showBalanceAmount ? `${t("demo.openCashflow")}. ${forecastLabel}: ${forecastAmount}` : t("demo.openCashflow")}
              onPress={() => go("plans")}
              style={styles.forecastTap}
              testID="today-cashflow-link"
            >
              <Text style={styles.forecastLabel}>{forecastLabel}</Text>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.forecastAmount}>{forecastAmount}</Text>
              <Text style={styles.forecastBreakdown}>
                {t("demo.v11ForecastBreakdown").replace("{wallets}", walletAmount).replace("{bills}", money(cashflowForecast.obligations, language))}
              </Text>
            </Tap>
          ) : (
            <View style={styles.forecastTap}>
              <Text style={styles.forecastLabel}>{t("demo.cashflowEstimate")}</Text>
              <Text style={styles.unavailable}>{t("demo.forecastUnavailable")}</Text>
            </View>
          )}
          {cashflowForecast.available ? (
            <Tap
              label={t(showBalanceAmount ? "demo.hideBalanceAmount" : "demo.showBalanceAmount")}
              onPress={() => setShowBalanceAmount((visible) => !visible)}
              style={styles.visibilityButton}
              testID="toggle-balance-amount"
              expanded={showBalanceAmount}
            >
              {showBalanceAmount
                ? <Eye size={20} color={zipppTheme.textPrimary} strokeWidth={1.8} />
                : <EyeOff size={20} color={zipppTheme.textPrimary} strokeWidth={1.8} />}
            </Tap>
          ) : null}
        </View>
      </View>

      <View style={styles.bills}>
        {cashflowForecast.available && includedBills.length ? includedBills.map((bill, index) => {
          const { Icon, background, foreground } = billIcon(bill.title);
          const dueDate = dateLabel(bill.date, language);
          const dueLabel = t("demo.v11DueOn").replace("{date}", dueDate);
          const meta = bill.date < todayISO ? `${dueLabel} · ${t("demo.overdue")}` : dueLabel;
          return (
            <View key={bill.id}>
              {index > 0 ? <View style={styles.billDivider} /> : null}
              <Tap
                label={`${translateData(bill.title, language)}, ${meta}, ${money(bill.amount, language)}`}
                onPress={() => openBill(bill)}
                style={styles.billRow}
                testID={`today-bill-${bill.id}`}
              >
                <View style={[styles.billIcon, { backgroundColor: background }]}>
                  <Icon size={20} color={foreground} strokeWidth={1.9} aria-hidden />
                </View>
                <View style={styles.billCopy}>
                  <Text numberOfLines={1} style={styles.billName}>{translateData(bill.title, language)}</Text>
                  <Text numberOfLines={1} style={[styles.billDate, bill.date < todayISO && styles.overdue]}>{meta}</Text>
                </View>
                <Text style={styles.billAmount}>{money(bill.amount, language)}</Text>
              </Tap>
            </View>
          );
        }) : cashflowForecast.available ? (
          <View style={styles.billsEmpty}><Text style={styles.billDate}>{t("demo.v11NoBills")}</Text></View>
        ) : null}
      </View>

      {pendingReceiptCount > 0 ? (
        <Tap
          label={receiptsLabel}
          onPress={() => go("inbox")}
          style={styles.receiptAction}
          testID="today-pending-receipts"
        >
          <ReceiptText size={21} color={zipppTheme.textPrimary} strokeWidth={1.8} aria-hidden />
          <Text style={styles.receiptLabel}>{receiptsLabel}</Text>
          <ChevronRight size={18} color={zipppTheme.textSecondary} strokeWidth={1.8} aria-hidden />
        </Tap>
      ) : null}

      <View style={styles.movementSection}>
        <View style={styles.movementHeader}>
          <Text accessibilityRole="header" style={styles.movementTitle}>{t("demo.latestSpending")}</Text>
          <Tap
            label={t(showWeekAmount ? "demo.hideWeekAmount" : "demo.showWeekAmount")}
            onPress={() => setShowWeekAmount((visible) => !visible)}
            style={styles.weekAmount}
            testID="toggle-week-amount"
            expanded={showWeekAmount}
          >
            <Text style={styles.weekLabel}>{t("demo.weekSpend")}</Text>
            <Text style={styles.weekValue}>{showWeekAmount ? money(weekTotal, language) : "•••••"}</Text>
            {showWeekAmount
              ? <Eye size={16} color={zipppTheme.textPrimary} strokeWidth={1.8} aria-hidden />
              : <EyeOff size={16} color={zipppTheme.textPrimary} strokeWidth={1.8} aria-hidden />}
          </Tap>
        </View>
        {recentExpenses.length ? recentExpenses.slice(0, 3).map((transaction) => {
          const appearance = homeTransactionAppearance(transaction.title, transaction.category);
          const Icon = appearance.Icon;
          const accountName = translateData(state.accounts.find((account) => account.id === transaction.accountId)?.name ?? "", language);
          return (
            <Tap
              key={transaction.id}
              label={`${translateData(transaction.title, language)}, ${money(transaction.amount, language)}`}
              onPress={() => selectTransaction(transaction.id)}
              style={styles.movementRow}
              testID={`today-movement-${transaction.id}`}
            >
              <View style={styles.movementStart}>
                <View style={[styles.movementIcon, { backgroundColor: appearance.backgroundColor }]}>
                  <Icon size={19} color={appearance.color} strokeWidth={1.9} aria-hidden />
                </View>
                <View style={styles.movementCopy}>
                  <Text numberOfLines={1} style={styles.movementName}>{translateData(transaction.title, language)}</Text>
                  <Text numberOfLines={1} style={styles.movementMeta}>{dateLabel(transaction.date, language)} · {t("demo.spendingKind")}</Text>
                </View>
              </View>
              <View style={styles.movementEnd}>
                <Text style={styles.movementAmount}>−{money(transaction.amount, language)}</Text>
                <Text numberOfLines={1} style={styles.movementAccount}>{accountName}</Text>
              </View>
            </Tap>
          );
        }) : <Text style={styles.emptyMovements}>{t("demo.emptySpending")}</Text>}
      </View>

    </View>
  );
}
