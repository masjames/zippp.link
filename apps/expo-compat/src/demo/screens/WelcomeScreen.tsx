import { Text, View } from "react-native";
import { ZipppBrand } from "../../design/ZipppBrand";
import { styles } from "../styles";
import { useDemo } from "../store";

export function WelcomeScreen() {
  const { button, connectedMode, go, localMobile, needsOnboarding, openSampleHome, t } = useDemo();
  return <>
  <View style={styles.welcomeIntro}>
    <ZipppBrand label={t("demo.brand")} />
    <Text accessibilityRole="header" style={styles.hero}>{t("demo.promise")}</Text>
    <Text style={styles.body}>{t(connectedMode ? "demo.connectedWelcomeBody" : "demo.welcomeBody")}</Text>
  </View>
  <View style={styles.welcomeActions}>
    {connectedMode ? button(t("demo.connectedStart"), () => go("setup")) : <>
      {button(t(needsOnboarding || !localMobile ? "demo.trySampleWorkspace" : "demo.openHome"), openSampleHome)}
      {button(t("demo.start"), () => go("setup"), true)}
    </>}
  </View>
</>;
}
