import { Text, View } from "react-native";
import { Button as UiButton, TextField } from "../../ui";
import { money, translateData } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";

export function WalletRenameScreen() {
  const { finance, goBack, language, saveWalletRename, setWalletRenameDraft, state, t, walletRenameDraft, walletRenameError, walletRenameId } = useDemo();
  const wallet = state.accounts.find((account) => account.id === walletRenameId);
  if (!wallet) return <View testID="wallet-rename-screen">{t("demo.transactionUnavailable")}</View>;
  return <View testID="wallet-rename-screen" style={{ width: "100%", gap: 12 }}>
    <View style={styles.transactionSummary}>
      <Text style={styles.rowMeta}>{t("demo.walletActivityBalance").replace("{amount}", money(wallet.balance, language))}</Text>
      <Text style={styles.transactionName}>{translateData(wallet.name, language)}</Text>
    </View>
    <TextField label={t("demo.walletName")} value={walletRenameDraft} onChangeText={setWalletRenameDraft} maxLength={200} testID="wallet-rename-name" />
    {walletRenameError ? <Text accessibilityRole="alert" style={styles.errorText}>{t(walletRenameError === "invalid" ? "demo.walletNameInvalid" : "demo.walletNameSaveFailed")}</Text> : null}
    <UiButton label={t("demo.saveWalletName")} onPress={saveWalletRename} disabled={finance.source !== "local" || finance.busy || finance.pending} testID="wallet-rename-save" />
    <UiButton variant="secondary" label={t("demo.cancel")} onPress={goBack} testID="wallet-rename-cancel" />
  </View>;
}
