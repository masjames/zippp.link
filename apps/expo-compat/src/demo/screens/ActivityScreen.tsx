import { StatementImport } from "../../StatementImport";
import { StyleSheet, Text, View } from "react-native";
import { Button as UiButton, Tap } from "../../ui";
import { getPeriodRange, queryExpensePeriod } from "../../spending-period";
import { dateLabel, formatPeriodRange, money, translateData } from "../model";
import { zipppTheme } from "../../../tamagui.config";
import { styles } from "../styles";
import { useDemo } from "../store";

export function ActivityScreen() {
  const { accountNameFor, activityFilter, activityPeriodKey, activitySearch, activityWalletId, choice, field, finance, go, language, localMode, openCashAdjustment, openWalletRename, selectTransaction, setActivityFilter, setActivityPeriodKey, setActivitySearch, setActivityWalletId, state, t, transactionKindLabel } = useDemo();
  const now = new Date();
  const periodQuery = activityPeriodKey
    ? queryExpensePeriod(state.transactions, activityPeriodKey, state.settings.cycleDay, now)
    : null;
  const periodRange = activityPeriodKey ? getPeriodRange(activityPeriodKey, state.settings.cycleDay, now) : null;
  const periodTransactions = periodQuery ? periodQuery.available ? periodQuery.transactions : [] : state.transactions;
  const wallet = state.accounts.find((item) => item.id === activityWalletId);
  const walletTransactions = wallet ? periodTransactions.filter((tx) => tx.accountId === wallet.id || tx.toAccountId === wallet.id) : periodTransactions;
  const matching = walletTransactions.filter((tx) => translateData(tx.title, language).toLowerCase().includes(activitySearch.toLowerCase()) && (activityFilter === "all" || tx.kind === activityFilter));
  const adjustmentRows = wallet?.kind === "cash" && finance.source === "local" && !activityPeriodKey && activityFilter === "all"
    ? (state.cashAdjustments ?? []).filter((item) => item.accountId === wallet.id && t("demo.cashAdjustmentLabel").toLowerCase().includes(activitySearch.toLowerCase()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
  const historyEntries = wallet?.kind === "cash"
    ? [
      ...matching.map((transaction) => ({ type: "transaction" as const, sortKey: transaction.date, transaction })),
      ...adjustmentRows.map((adjustment) => ({ type: "adjustment" as const, sortKey: adjustment.createdAt, adjustment })),
    ].sort((a, b) => b.sortKey.localeCompare(a.sortKey))
    : matching.map((transaction) => ({ type: "transaction" as const, sortKey: transaction.date, transaction }));
  const filtered = activityWalletId !== null || activityPeriodKey !== null || activitySearch !== "" || activityFilter !== "all";
  const periodRangeLabel = periodRange ? formatPeriodRange(periodRange, language) : "";
  return <>
    <Text accessibilityRole="header" style={activityStyles.heading} testID="activity-list-heading">{t(activityPeriodKey ? "demo.periodExpenses" : activityWalletId ? "demo.walletActivityTitle" : filtered ? `demo.filter.${activityFilter}` : "demo.v11ActivityAll")}</Text>
    {wallet ? <View style={activityStyles.walletBanner} testID="activity-wallet-filter">
      <View style={activityStyles.walletBannerCopy}>
        <Text style={activityStyles.walletName}>{translateData(wallet.name, language)}</Text>
        <Text style={activityStyles.walletBalance}>{t("demo.walletActivityBalance").replace("{amount}", money(wallet.balance, language))}</Text>
      </View>
      <View style={activityStyles.walletActions}>
        {finance.source === "local" ? <Tap label={t("demo.renameWallet")} onPress={() => openWalletRename(wallet.id)} style={activityStyles.walletAction} testID="wallet-rename-open">
          <Text style={activityStyles.clearPeriodText}>{t("demo.renameWallet")}</Text>
        </Tap> : null}
        <Tap label={t("demo.clearWalletFilter")} onPress={() => setActivityWalletId(null)} style={activityStyles.walletAction} testID="activity-wallet-clear">
          <Text style={activityStyles.clearPeriodText}>{t("demo.clearPeriodShort")}</Text>
        </Tap>
      </View>
    </View> : null}
    {wallet?.kind === "cash" && finance.source === "local" ? <UiButton label={t("demo.adjustCashBalance")} onPress={() => openCashAdjustment(wallet.id)} disabled={finance.busy || finance.pending} testID="cash-adjust-open" /> : null}
    {activityPeriodKey ? (
      <View style={activityStyles.periodBanner} testID="activity-period-banner">
        <Text style={activityStyles.periodBannerText}>{t("demo.activityPeriodRange").replace("{range}", periodRangeLabel)}</Text>
        <Tap label={t("demo.clearPeriod")} onPress={() => setActivityPeriodKey(null)} style={activityStyles.clearPeriod} testID="activity-period-clear">
          <Text style={activityStyles.clearPeriodText}>{t("demo.clearPeriodShort")}</Text>
        </Tap>
      </View>
    ) : null}
    {field(t("demo.search"), activitySearch, setActivitySearch)}
    <View style={styles.choices}>{(["all", "expense", "income", "transfer"] as const).map((filter) =>
      choice(t(`demo.filter.${filter}`), activityFilter === filter, () => setActivityFilter(filter)))}</View>
    <View testID="activity-transaction-list">{historyEntries.map((entry) => {
      if (entry.type === "adjustment") {
        const adjustment = entry.adjustment;
        const title = t("demo.cashAdjustmentLabel");
        const detail = [accountNameFor(adjustment.accountId), dateLabel(adjustment.createdAt.slice(0, 10), language)].filter(Boolean).join(" · ");
        const amount = `${adjustment.delta < 0 ? "−" : "+"}${money(Math.abs(adjustment.delta), language)}`;
        return <View key={adjustment.id} style={activityStyles.row} testID={`cash-adjustment-row-${adjustment.id}`}>
          <View style={activityStyles.details}>
            <Text style={activityStyles.title}>{title}</Text>
            <Text style={activityStyles.detail}>{detail}</Text>
          </View>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={activityStyles.amount}>{amount}</Text>
        </View>;
      }
      const tx = entry.transaction;
      const title = tx.kind === "transfer" ? transactionKindLabel(tx.kind) : translateData(tx.title, language);
      const account = tx.kind === "transfer"
        ? [accountNameFor(tx.accountId), accountNameFor(tx.toAccountId)].filter(Boolean).join(" → ")
        : accountNameFor(tx.accountId);
      const detail = [account, dateLabel(tx.date, language)].filter(Boolean).join(" · ");
      const sign = tx.kind === "transfer" && wallet
        ? tx.accountId === wallet.id ? "−" : "+"
        : tx.kind === "expense" ? "−" : tx.kind === "income" ? "+" : "";
      const amount = `${sign}${money(tx.amount, language)}`;
      return <View key={tx.id} testID={`activity-row-${tx.id}`}>
        <Tap label={`${title}, ${detail}, ${amount}`} onPress={() => selectTransaction(tx.id)} style={activityStyles.row} testID={`transaction-${tx.id}`}>
          <View style={activityStyles.details}>
            <Text style={activityStyles.title}>{title}</Text>
            <Text style={activityStyles.detail}>{detail}</Text>
          </View>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={activityStyles.amount}>{amount}</Text>
        </Tap>
      </View>;
    })}</View>
    {historyEntries.length === 0 ? <>
      <Text style={styles.body}>{periodQuery && !periodQuery.available ? t("demo.periodUnavailable") : activityPeriodKey && activitySearch === "" && activityFilter === "all" ? t("demo.periodEmpty") : filtered ? t("demo.noMatches") : t("demo.emptyActivity")}</Text>
      <UiButton variant="secondary" label={t(activityPeriodKey ? "demo.clearPeriod" : activityWalletId ? "demo.clearWalletFilter" : filtered ? "demo.clearActivityFilter" : "demo.addExpense")}
        onPress={activityPeriodKey ? () => setActivityPeriodKey(null) : activityWalletId ? () => setActivityWalletId(null) : filtered ? () => { setActivitySearch(""); setActivityFilter("all"); } : () => go("expense")} />
    </> : null}
    {localMode ? <StatementImport key={finance.identity} finance={finance} accounts={state.accounts} language={language}
      accountLabel={(name) => translateData(name, language)} formatAmount={(amount) => money(amount, language)} /> : null}
  </>;
}

const activityStyles = StyleSheet.create({
  heading: { color: zipppTheme.textPrimary, fontSize: 16, lineHeight: 22, fontWeight: "700" },
  walletBanner: { width: "100%", minHeight: 58, paddingHorizontal: 12, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 14, backgroundColor: "#E9EDE2" },
  walletBannerCopy: { flex: 1, minWidth: 0, gap: 2 },
  walletName: { color: zipppTheme.textPrimary, fontSize: 14, lineHeight: 19, fontWeight: "700" },
  walletBalance: { color: zipppTheme.textSecondary, fontSize: 12, lineHeight: 17, fontWeight: "600" },
  walletActions: { alignItems: "flex-end", gap: 0 },
  walletAction: { minHeight: 32, justifyContent: "center", alignItems: "flex-end" },
  periodBanner: { width: "100%", minHeight: 44, paddingHorizontal: 12, paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 14, backgroundColor: "#E9EDE2" },
  periodBannerText: { flex: 1, minWidth: 0, color: zipppTheme.textPrimary, fontSize: 13, lineHeight: 18, fontWeight: "700" },
  clearPeriod: { minWidth: 44, minHeight: 44, alignItems: "flex-end", justifyContent: "center" },
  clearPeriodText: { color: zipppTheme.actionBackground, fontSize: 13, lineHeight: 18, fontWeight: "700" },
  row: { width: "100%", minHeight: 57, flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: zipppTheme.borderDecorative },
  details: { flex: 1, minWidth: 0 },
  title: { color: zipppTheme.textPrimary, fontSize: 15, lineHeight: 21, fontWeight: "600" },
  detail: { color: zipppTheme.textSecondary, fontSize: 13, lineHeight: 18, fontWeight: "600" },
  amount: { maxWidth: "46%", color: zipppTheme.textPrimary, fontSize: 16, lineHeight: 22, fontWeight: "700", textAlign: "right", fontVariant: ["tabular-nums"] },
});
