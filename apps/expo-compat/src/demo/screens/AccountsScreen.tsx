import { Text, View } from "react-native";
import { money, translateData } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";

export function AccountsScreen() {
  const { accountBalance, accountError, accountKind, accountKindLabel, accountName, button, choice, createAccount, everydayBalance, expenseAccounts, field, formError, language, setAccountBalance, setAccountKind, setAccountName, setShowSavings, setTransferAmount, setTransferFrom, setTransferTo, showSavings, state, t, transferAmount, transferFrom, transferMoney, transferTo } = useDemo();
  const accountsToShow = showSavings ? state.accounts : state.accounts.filter((account) => account.kind !== "savings");
  return <>
    <View>
      <Text style={styles.body}>{t("demo.balance")}</Text>
      <Text style={styles.overviewAmount}>{money(everydayBalance, language)}</Text>
    </View>
    <View>{accountsToShow.map((account) => (
      <View key={account.id} style={styles.row}>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionName}>{translateData(account.name, language)}</Text>
          <Text style={styles.rowMeta}>{accountKindLabel(account.kind)}</Text>
        </View>
        <Text style={styles.transactionAmount}>{money(account.balance, language)}</Text>
      </View>
    ))}</View>
    {button(showSavings ? t("demo.hideSavings") : t("demo.showSavings"), () => setShowSavings((value) => !value), true)}
    <Text style={styles.sectionTitle}>{t("demo.addAccount")}</Text>
    {field(t("demo.accountName"), accountName, setAccountName)}
    {field(t("demo.openingBalance"), accountBalance, setAccountBalance, "numeric")}
    <View style={styles.choices}>{(["bank", "wallet", "cash", "savings"] as const).map((kind) =>
      choice(accountKindLabel(kind), accountKind === kind, () => setAccountKind(kind)))}</View>
    {accountError}
    {button(t("demo.addAccount"), createAccount)}
    <Text style={styles.sectionTitle}>{t("demo.transfer")}</Text>
    <Text style={styles.fieldLabel}>{t("demo.transferFrom")}</Text>
    <View style={styles.choices}>{expenseAccounts.map((account) =>
      choice(account.label, transferFrom === account.value, () => setTransferFrom(account.value), account.value))}</View>
    <Text style={styles.fieldLabel}>{t("demo.transferTo")}</Text>
    <View style={styles.choices}>{expenseAccounts.map((account) =>
      choice(account.label, transferTo === account.value, () => setTransferTo(account.value), account.value))}</View>
    {field(t("demo.amount"), transferAmount, setTransferAmount, "numeric")}
    {formError ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.transferInvalid")}</Text> : null}
    {button(t("demo.transfer"), transferMoney)}
  </>;
}
