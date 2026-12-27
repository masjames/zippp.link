import { Tap, Button as UiButton } from "../../ui";
import { Linking, Text, View } from "react-native";
import { ZipppIcon } from "../../design/ZipppIcon";
import { styles } from "../styles";
import { useDemo } from "../store";
import { zipppTheme } from "../../../tamagui.config";

export function ReceiptScreen() {
  const { cameraBlocked, captureSampleReceipt, connectedMode, go, localMode, pendingReceiptCount, photoError, pickPhoto, t } = useDemo();
  return <>
  <View style={styles.captureInboxBar}>
    <Text style={styles.captureStatus}>{t("demo.captureBody")}</Text>
    <Tap label={`${t("demo.inboxShort")} · ${pendingReceiptCount}`} onPress={() => go("inbox")} style={styles.captureInboxButton} testID="capture-inbox">
      <Text style={styles.captureInboxButtonText}>{t("demo.inboxShort")} · {pendingReceiptCount}</Text>
      <ZipppIcon name="chevron-right" size={14} color={zipppTheme.textSecondary} />
    </Tap>
  </View>
  <View style={styles.cameraArea}>
    <View style={styles.cameraFrame} pointerEvents="none">
      <View style={[styles.cameraCorner, styles.cameraCornerTopLeft]} />
      <View style={[styles.cameraCorner, styles.cameraCornerTopRight]} />
      <View style={[styles.cameraCorner, styles.cameraCornerBottomLeft]} />
      <View style={[styles.cameraCorner, styles.cameraCornerBottomRight]} />
    </View>
    <Text style={styles.cameraCopy}>{t("demo.paperReceipt")}</Text>
  </View>
  <View style={styles.captureControl}>
    <Tap label={t("demo.takePhoto")} onPress={() => { void pickPhoto(true); }} style={styles.captureShutter}>
      <View style={styles.captureShutterInner} />
    </Tap>
    <Text style={styles.captureLabel}>{t("demo.takePhoto")}</Text>
  </View>
  <View style={styles.cameraUtilities}>
    <Tap label={t("demo.choosePhoto")} onPress={() => { void pickPhoto(false); }} hitSlop={8} style={styles.textTap}>
      <Text style={styles.cameraUtilityText}>{t("demo.choosePhoto")}</Text>
    </Tap>
    <Tap label={t("demo.manualExpense")} onPress={() => go("expense")} hitSlop={8} style={styles.textTap}>
      <Text style={styles.cameraUtilityText}>{t("demo.manualExpense")}</Text>
    </Tap>
  </View>
  {connectedMode ? null : <Tap label={t("demo.simulateCapture")} onPress={captureSampleReceipt} hitSlop={8} style={styles.sampleCaptureButton}>
    <Text style={styles.sampleCaptureText}>{t("demo.simulateCapture")}</Text>
  </Tap>}
  {photoError ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.photoError")}</Text> : null}
  {cameraBlocked ? <>
    <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.cameraBlocked")}</Text>
    <UiButton variant="secondary" label={t("demo.openSettings")} onPress={() => { void Linking.openSettings(); }} />
  </> : null}
  <Text style={styles.captureFootnote}>{t(connectedMode ? "demo.sheetCaptureFootnote" : localMode ? "demo.mockScanNote" : "demo.captureFootnote")}</Text>
</>;
}
