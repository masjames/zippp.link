import { Linking, Platform, Text } from "react-native";
import { disconnectLedger, signOutConnected } from "../../connected-account";
import { styles } from "../styles";
import { useDemo } from "../store";

export function SettingsScreen() {
  const { accountMessage, notificationNotice, remindersSupported, button, connectedMode, finance, go, language, localMobile, localMode, reset, router, row, setAccountMessage, setPreference, state, switchLanguage, t } = useDemo();
  return <>
  {button(t("demo.accounts"), () => go("accounts"), true)}
  {row(t("demo.notifications"), state.settings.notifications ? t("demo.on") : t("demo.off"))}
  {notificationNotice ? <Text accessibilityRole="alert" style={styles.body}>{t(notificationNotice)}</Text>
    : !remindersSupported ? <Text style={styles.body}>{t("demo.notificationsAppOnly")}</Text>
    : localMode && state.settings.notifications ? <Text style={styles.body}>{t("demo.notificationsOn")}</Text>
    : localMode ? null : <Text style={styles.muted}>{t("demo.notificationPreferenceLocal")}</Text>}
  {notificationNotice === "demo.notificationsBlocked" ? button(t("demo.openSettings"), () => { void Linking.openSettings(); }, true) : null}
  {button(t("demo.toggleNotifications"), () => setPreference("notifications", !state.settings.notifications))}
  {row(t("demo.coaching"), state.settings.coaching ? t("demo.on") : t("demo.off"))}
  {button(t("demo.toggleCoaching"), () => setPreference("coaching", !state.settings.coaching), true)}
  {button(t("demo.coaching"), () => go("coaching"), true)}
  {button(t("demo.wellbeing"), () => go("wellbeing"), true)}
  {row(t("demo.language"), language === "en" ? t("demo.english") : t("demo.indonesian"))}
  {button(t("demo.switchLanguage"), switchLanguage, true)}
  {localMobile && !connectedMode ? button(t("demo.previewWelcome"), () => go("welcome"), true) : null}
  {connectedMode ? <>
    {button(t("app.space.title"), () => go("spaces"), true)}
    {Platform.OS === "web" ? button(t("app.topup.title"), () => router.push("/topup"), true) : null}
    <Text style={styles.muted}>{t("app.native.disconnectHelp")}</Text>
    {button(t("app.native.disconnect"), async () => { if (await disconnectLedger()) await finance.run(); else setAccountMessage("app.connect.error"); }, true)}
    {button(t("app.auth.signout"), async () => { if (await signOutConnected()) await finance.run(); else setAccountMessage("app.connect.error"); }, true)}
    {accountMessage ? <Text accessibilityRole="alert" style={styles.errorText}>{t(accountMessage)}</Text> : null}
  </> : button(t("demo.reset"), reset, true)}
</>;
}
