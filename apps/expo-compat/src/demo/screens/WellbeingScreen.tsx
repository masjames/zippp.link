import { Text } from "react-native";
import { styles } from "../styles";
import { useDemo } from "../store";

export function WellbeingScreen() {
  const { button, go, localMode, row, saveCheckIn, state, t } = useDemo();
  const latest = state.checkIns.at(-1);
  return <>
    {row(t("demo.checkinPrompt"), t("demo.checkinQuestion"))}
    {button(t("demo.answerSteady"), () => saveCheckIn("steady"))}
    {button(t("demo.answerConcern"), () => saveCheckIn("concern"), true)}
    {latest ? row(t("demo.savedReflection"), t(latest === "steady" ? "demo.answerSteady" : "demo.answerConcern")) : null}
    <Text style={styles.muted}>{t(localMode ? "demo.checkInStoredLocally" : "demo.recordedInMemory")}</Text>
    {button(t("demo.done"), () => go("home"), true)}
  </>;
}
