import { Image, Text, View } from "react-native";
import { discardDemoReceipt } from "../../demo-api";
import { styles } from "../styles";
import { translateData } from "../model";
import { useDemo } from "../store";

export function ReceiptReviewScreen() {
  const { button, choice, field, finance, finishReceipt, formError, go, language, localMode, receiptAccountId, receiptAmount, receiptDate, receiptTitle, row, saveReceiptForLater, selectedReceiptId, setReceiptAccountId, setReceiptAmount, setReceiptDate, setReceiptTitle, setSelectedReceiptId, setState, state, switchTab, t } = useDemo();
  const receipt = state.receipts.find((item) => item.id === selectedReceiptId && item.status === "pending");
  if (!receipt) {
    return <>{row(t("demo.noReceipt"), t("demo.allReviewed"))}{button(t("demo.backInbox"), () => go("inbox"))}</>;
  }
  return <>
    {receipt.photoUri?.startsWith("drive:") ? <Text style={styles.muted}>{t("app.connect.photoInDrive")}</Text>
      : receipt.photoUri ? <Image source={{ uri: receipt.photoUri }} style={styles.photoPreview} resizeMode="contain" accessibilityLabel={t("demo.photoDraft")} /> : null}
    {receipt.source === "mock" ? <Text style={styles.mockScanNote}>{t("demo.mockScanNote")}</Text> : null}
    {field(t("demo.amount"), receiptAmount, setReceiptAmount, "numeric")}
    {field(t("demo.merchant"), receiptTitle, setReceiptTitle)}
    <Text style={styles.fieldLabel}>{t("demo.account")}</Text>
    <View style={styles.choices}>{state.accounts.map((account) =>
      choice(translateData(account.name, language), receiptAccountId === account.id, () => setReceiptAccountId(account.id)))}</View>
    {field(t("demo.date"), receiptDate, setReceiptDate)}
    {formError ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.receiptInvalid")}</Text> : null}
    {button(t("demo.approveReceipt"), () => finishReceipt(receipt.id))}
    {button(t("demo.saveNext"), () => finishReceipt(receipt.id, true), true)}
    {button(t("demo.saveForLater"), () => saveReceiptForLater(receipt.id), true)}
    {button(t("demo.discardReceipt"), async () => {
      if (localMode) {
        if (!await finance.run({ type: "receipt.discard", receiptId: receipt.id })) return;
      } else setState((current) => discardDemoReceipt(current, receipt.id));
      setSelectedReceiptId(null);
      switchTab("inbox");
    }, true)}
  </>;
}
