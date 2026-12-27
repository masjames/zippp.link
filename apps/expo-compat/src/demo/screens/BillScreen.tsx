import { Text } from "react-native";
import { styles } from "../styles";
import { useDemo } from "../store";

export function BillScreen() {
  const { billAmount, billDate, billEdit, billEditOutdated, billRecurring, billReminder, billTitle, button, choice, field, formError, localMode, remindersSupported, saveBill, setBillAmount, setBillDate, setBillRecurring, setBillReminder, setBillTitle, t } = useDemo();
  return billEditOutdated ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.billChanged")}</Text> : <>
  {field(t("demo.paymentName"), billTitle, setBillTitle)}
  {field(t("demo.amount"), billAmount, setBillAmount, "numeric")}
  {field(t("demo.paymentDate"), billDate, setBillDate, "default", t("demo.paymentDateFormat"))}
  {choice(t("demo.recurring"), billRecurring, () => setBillRecurring((value) => !value))}
  {choice(t("demo.reminder"), billReminder, () => setBillReminder((value) => !value))}
  {billReminder ? <Text style={styles.muted}>{t(remindersSupported && localMode ? "demo.reminderDelivered" : "demo.reminderPreference")}</Text> : null}
  {formError ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.paymentInvalid")}</Text> : null}
  {button(t(billEdit ? "demo.saveChanges" : "demo.savePayment"), saveBill)}
</>;
}
