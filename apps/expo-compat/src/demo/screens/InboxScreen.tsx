import { Camera, ReceiptText } from "lucide-react-native";
import { Image, Text, View } from "react-native";
import { Button as UiButton, Tap } from "../../ui";
import { ZipppIcon } from "../../design/ZipppIcon";
import { dateLabel, translateData } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";
import { zipppTheme } from "../../../tamagui.config";

export function InboxScreen() {
  const { go, language, pendingReceiptCount, pendingReceipts, selectReceipt, t } = useDemo();
  return <>
  <View style={styles.inboxToolbar}>
    <Text style={styles.inboxCount}>{pendingReceiptCount} {t("demo.awaitingReview")}</Text>
    <Tap label={t("demo.captureShort")} onPress={() => go("receipt")} style={styles.inboxCaptureButton}>
      <Camera size={14} color={zipppTheme.textPrimary} strokeWidth={1.8} />
      <Text style={styles.inboxCaptureText}>{t("demo.captureShort")}</Text>
    </Tap>
  </View>
  <Text style={styles.inboxNoticeText}>{t("demo.inboxNotice")}</Text>
  {pendingReceipts.map((receipt) => (
    <View key={receipt.id} style={styles.inboxReceiptItem}>
      {receipt.photoUri && !receipt.photoUri.startsWith("drive:")
        ? <Image source={{ uri: receipt.photoUri }} style={styles.inboxReceiptThumb} resizeMode="cover" />
        : <View style={styles.inboxReceiptPlaceholder}><ReceiptText size={22} color={zipppTheme.actionBackground} strokeWidth={1.8} /></View>}
      <View style={styles.inboxReceiptInfo}>
        <Text numberOfLines={1} style={styles.inboxReceiptTitle}>{receipt.title ? translateData(receipt.title, language) : t("demo.photoDraft")}</Text>
        <Text style={styles.inboxReceiptDetail}>{receipt.date ? dateLabel(receipt.date, language) : t(receipt.amount > 0 ? "demo.ready" : "demo.needsDetails")}</Text>
        {receipt.source === "mock" ? <Text style={styles.mockScanNote}>{t("demo.mockScanNote")}</Text> : null}
      </View>
      <Text style={[styles.inboxReceiptStatus, receipt.amount > 0 && styles.inboxReceiptStatusReady]}>{t(receipt.amount > 0 ? "demo.ready" : "demo.needsDetails")}</Text>
      <Tap label={t("demo.reviewAction")} onPress={() => selectReceipt(receipt.id)} style={styles.inboxReviewButton} testID={`review-${receipt.id}`}>
        <Text style={styles.inboxReviewText}>{t("demo.reviewAction")}</Text>
        <ZipppIcon name="chevron-right" size={16} color={zipppTheme.background} />
      </Tap>
    </View>
  ))}
  {pendingReceiptCount === 0 ? (
    <View style={styles.inboxEmptyCard}>
      <Text style={styles.inboxEmptyText}>{t("demo.inboxEmpty")}</Text>
      <UiButton label={t("demo.captureReceipt")} onPress={() => go("receipt")} />
    </View>
  ) : null}
  <Text style={styles.inboxFootnote}>{t("demo.inboxFootnote")}</Text>
</>;
}
