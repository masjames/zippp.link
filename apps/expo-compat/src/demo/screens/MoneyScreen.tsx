import { Tap } from "../../ui";
import { Text, View, useWindowDimensions } from "react-native";
import { getPeriodRange, queryExpensePeriod } from "../../spending-period";
import { dateLabel, formatPeriodRange, money, translateData } from "../model";
import { moneyV11Styles as styles } from "../money-v11.styles";
import { useDemo } from "../store";

function WalletIllustration() {
  return (
    <View style={styles.walletArt} accessible={false}>
      <View style={styles.walletArtBack} />
      <View style={styles.walletArtCard} />
      <View style={styles.walletArtBody} />
      <View style={styles.walletArtClasp} />
    </View>
  );
}

export function MoneyScreen() {
  const { cashflowForecast, everydayBalance, go, language, selectedPeriodKey, setActivityPeriodKey, setActivityWalletId, setPeriodPickerMode, state, t } = useDemo();
  const compactSpendingLayout = useWindowDimensions().width <= 390;
  const wallets = state.accounts.filter((account) => account.kind !== "savings");
  const savings = state.accounts.filter((account) => account.kind === "savings").reduce((sum, account) => sum + account.balance, 0);
  const now = new Date();
  const selectedRange = getPeriodRange(selectedPeriodKey, state.settings.cycleDay, now);
  const selectedQuery = queryExpensePeriod(state.transactions, selectedPeriodKey, state.settings.cycleDay, now);
  const recordedAmount = selectedQuery.available ? money(selectedQuery.total, language) : t("demo.periodAmountUnavailable");
  const recordedRange = selectedRange ? formatPeriodRange(selectedRange, language) : t("demo.periodUnavailable");
  const forecastLabel = cashflowForecast.available
    ? [
      t("demo.v11ForecastUntil").replace("{date}", dateLabel(cashflowForecast.nextCycleISO, language)),
      money(cashflowForecast.remaining, language),
      t("demo.v11Money.forecastWallets").replace("{amount}", money(cashflowForecast.spendable, language)),
      t("demo.v11Money.forecastBills").replace("{amount}", money(cashflowForecast.obligations, language)),
      t("demo.openCashflow"),
    ].join(". ")
    : `${t("demo.v11Money.forecastUnavailableTitle")}. ${t("demo.v11Money.forecastUnavailableBody")} ${t("demo.openCashflow")}`;

  return (
    <View style={styles.screen}>
      <View style={styles.walletCard}>
        <WalletIllustration />
        <Text style={styles.walletLabel}>{t("demo.v11Money.inYourWallets")}</Text>
        <Text testID="money-wallet-balance" style={styles.walletTotal}>{money(everydayBalance, language)}</Text>
        <View style={styles.walletRows}>
          {wallets.length ? wallets.map((account) => (
            <Tap
              key={account.id}
              label={t("demo.viewWalletActivity").replace("{name}", translateData(account.name, language)).replace("{amount}", money(account.balance, language))}
              onPress={() => { setActivityPeriodKey(null); setActivityWalletId(account.id); go("activity"); }}
              style={styles.walletRow}
              testID={`money-wallet-${account.id}`}
            >
              <Text numberOfLines={1} style={styles.walletName}>{translateData(account.name, language)}</Text>
              <Text style={styles.walletAmount}>{money(account.balance, language)}</Text>
              <Text accessible={false} style={styles.chevron}>›</Text>
            </Tap>
          )) : (
            <View style={styles.walletEmpty}>
              <Text style={styles.walletEmptyTitle}>{t("demo.v11Money.noWallets")}</Text>
              <Text style={styles.walletEmptyBody}>{t("demo.v11Money.noWalletsBody")}</Text>
            </View>
          )}
        </View>
      </View>

      <Tap
        label={forecastLabel}
        onPress={() => go("plans")}
        style={styles.forecastCard}
        testID="money-forecast"
      >
        {cashflowForecast.available ? <>
          <View style={styles.forecastHeader}>
            <Text style={styles.forecastTitle}>{t("demo.v11ForecastUntil").replace("{date}", dateLabel(cashflowForecast.nextCycleISO, language))}</Text>
            <Text accessible={false} style={styles.chevron}>›</Text>
          </View>
          <Text style={styles.forecastAmount}>{money(cashflowForecast.remaining, language)}</Text>
          <Text style={styles.forecastDetail}>
            {t("demo.v11Money.forecastWallets").replace("{amount}", money(cashflowForecast.spendable, language))}
          </Text>
          <Text style={styles.forecastDetail}>
            {t("demo.v11Money.forecastBills").replace("{amount}", money(cashflowForecast.obligations, language))}
          </Text>
        </> : (
          <View style={styles.forecastUnavailable}>
            <Text style={styles.forecastUnavailableTitle}>{t("demo.v11Money.forecastUnavailableTitle")}</Text>
            <Text testID="money-forecast-unavailable" style={styles.forecastUnavailableBody}>
              {t("demo.v11Money.forecastUnavailableBody")}
            </Text>
          </View>
        )}
      </Tap>

      <View style={styles.spendingCard}>
        <Text style={styles.spendingTitle}>{t("demo.v11Money.recordedSpending")}</Text>
        <View style={[styles.spendingLine, compactSpendingLayout && styles.spendingLineCompact]}>
          <Tap
            label={`${t("demo.v11Money.recordedSpending")}, ${recordedAmount}, ${recordedRange}`}
            onPress={() => { setActivityWalletId(null); setActivityPeriodKey(selectedPeriodKey); go("activity"); }}
            style={[styles.spendingTotalTap, compactSpendingLayout && styles.spendingTotalTapCompact]}
            testID="money-recorded-spending"
          >
            <Text testID="money-recorded-spending-amount" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.spendingAmount}>{recordedAmount}</Text>
          </Tap>
          <Tap
            label={`${t("demo.spendingPeriod")}, ${recordedRange}`}
            onPress={() => {
              setPeriodPickerMode(selectedPeriodKey.startsWith("month:") ? "month" : "cycle");
              go("spending-period");
            }}
            style={[styles.periodPicker, compactSpendingLayout && styles.periodPickerCompact]}
            testID="money-period-picker"
          >
            <Text testID="money-recorded-spending-range" style={[styles.spendingPeriod, compactSpendingLayout && styles.spendingPeriodCompact]}>{recordedRange}</Text>
            <Text accessible={false} style={styles.chevron}>›</Text>
          </Tap>
        </View>
      </View>

      <Tap label={`${t("demo.v11Money.moneySetAside")}, ${money(savings, language)}`} onPress={() => go("goal")} style={styles.savingsCard} testID="money-savings-card">
        <View style={styles.savingsLine}>
          <Text style={styles.savingsTitle}>{t("demo.v11Money.moneySetAside")}</Text>
          <Text testID="money-savings" style={styles.savingsAmount}>{money(savings, language)}</Text>
        </View>
        <Text style={styles.savingsLabel}>{t("demo.v11Money.savingsLabel")}</Text>
      </Tap>

      <View style={styles.actions}>
        <Tap label={t("demo.addExpense")} onPress={() => go("expense")} style={styles.action}>
          <Text style={styles.actionText}>{t("demo.addExpense")}</Text>
        </Tap>
        <Tap label={t("demo.recordIncome")} onPress={() => go("income")} style={styles.action}>
          <Text style={styles.actionText}>{t("demo.recordIncome")}</Text>
        </Tap>
      </View>
      <View style={styles.links}>
        <Tap label={t("demo.accounts")} onPress={() => go("accounts")} style={styles.link}>
          <Text style={styles.linkText}>{t("demo.accounts")}</Text>
        </Tap>
        <Tap label={t("demo.cashflow")} onPress={() => go("plans")} style={styles.link}>
          <Text style={styles.linkText}>{t("demo.cashflow")}</Text>
        </Tap>
      </View>
    </View>
  );
}
