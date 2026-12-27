import { Text } from "react-native";
import { styles } from "../styles";
import { useDemo } from "../store";

export function CoachingScreen() {
  const { button, respondToCoaching, row, setPreference, state, t } = useDemo();
  const latest = state.coachingChoices.at(-1);
  return state.settings.coaching ? <>
    {row(t("demo.optionalTip"), t("demo.coachingPrompt"))}
    {button(t("demo.helpful"), () => respondToCoaching("helpful"))}
    {button(t("demo.skip"), () => respondToCoaching("skip"), true)}
    {latest ? row(t("demo.choiceSaved"), t(latest === "helpful" ? "demo.helpful" : "demo.skip")) : null}
  </> : <>
    <Text style={styles.body}>{t("demo.coachingOptIn")}</Text>
    {button(t("demo.enableCoaching"), () => setPreference("coaching", true))}
  </>;
}
