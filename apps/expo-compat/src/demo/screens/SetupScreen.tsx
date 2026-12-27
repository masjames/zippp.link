import { Text, View } from "react-native";
import { styles } from "../styles";
import { useDemo } from "../store";

export function SetupScreen() {
  const { accountBalance, accountError, accountKind, accountKindLabel, accountName, button, choice, connectedMode, createAccount, field, localMobile, needsOnboarding, openSampleHome, setAccountBalance, setAccountKind, setAccountName, t } = useDemo();
  return <>
  <Text style={styles.body}>{t(connectedMode && needsOnboarding ? "demo.connectedSetupBody" : needsOnboarding ? "demo.localSetupBody" : "demo.setupBody")}</Text>
  {(!localMobile || needsOnboarding) ? <>
    {field(t("demo.accountName"), accountName, setAccountName)}
    {field(t("demo.openingBalance"), accountBalance, setAccountBalance, "numeric")}
    <Text style={styles.fieldLabel}>{t("demo.accountType")}</Text>
    <View style={styles.choices}>{(["bank", "wallet", "cash"] as const).map((kind) => choice(accountKindLabel(kind), accountKind === kind, () => setAccountKind(kind)))}</View>
    {accountError}
    {button(t(needsOnboarding ? "demo.addAccountAndContinue" : "demo.addAccount"), createAccount)}
  </> : null}
  {connectedMode && needsOnboarding ? null : button(t(needsOnboarding ? "demo.useSampleAccounts" : "demo.finishSetup"), openSampleHome, true)}
</>;
}
