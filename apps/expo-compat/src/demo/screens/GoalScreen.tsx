import { Text, View } from "react-native";
import { money, translateData } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";

export function GoalScreen() {
  const { button, choice, field, formError, go, goalContribution, goalContributionError, goalName, goalSourceId, goalTarget, language, moveToSavings, row, saveGoal, setGoalContribution, setGoalName, setGoalSourceId, setGoalTarget, state, t } = useDemo();
  const savings = state.accounts.find((account) => account.id === state.goal.accountId && account.kind === "savings");
  return <>
    {row(t("demo.goal"), translateData(state.goal.name, language))}
    {field(t("demo.goalName"), goalName, setGoalName)}
    {field(t("demo.target"), goalTarget, setGoalTarget, "numeric")}
    {savings ? row(t("demo.saved"), money(savings.balance, language)) : null}
    {row(t("demo.target"), money(state.goal.target, language))}
    {formError ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.goalInvalid")}</Text> : null}
    {button(t("demo.saveGoal"), saveGoal)}
    {row(t("demo.transferNote"), t("demo.transferExplainer"))}
    {savings ? <>
      {row(t("demo.transferTo"), translateData(savings.name, language))}
      <Text style={styles.fieldLabel}>{t("demo.transferFrom")}</Text>
      <View style={styles.choices}>{state.accounts.filter((account) => account.kind !== "savings").map((account) =>
        choice(translateData(account.name, language), goalSourceId === account.id, () => setGoalSourceId(account.id), account.id))}</View>
      {field(t("demo.contribution"), goalContribution, setGoalContribution, "numeric")}
      {goalContributionError ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.transferInvalid")}</Text> : null}
      {button(t("demo.moveMoney"), moveToSavings)}
    </> : <Text style={styles.muted}>{t("demo.goalSavingsUnavailable")}</Text>}
    {button(t("demo.viewAccounts"), () => go("accounts"), true)}
  </>;
}
