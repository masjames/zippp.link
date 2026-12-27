import { CalendarDays } from "lucide-react-native";
import { Text, View } from "react-native";
import { ChipGroup, SelectField, TextField, Button as UiButton } from "../../ui";
import { ZipppIcon } from "../../design/ZipppIcon";
import { expenseCategories, expenseCategoryIcons, translateData } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";
import { zipppTheme } from "../../../tamagui.config";

export function ExpenseScreen() {
  const { accountId, changeExpenseDate, connectedMode, expenseAccounts, expenseAmount, expenseCategory, expenseDateInput, expenseTitle, finance, formError, language, localMode, saveExpense, setAccountId, setExpenseAmount, setExpenseCategory, setExpenseTitle, t } = useDemo();
  const categories = expenseCategories.map((value) => ({ value, label: translateData(value, language), icon: expenseCategoryIcons[value as keyof typeof expenseCategoryIcons] }));
  return <>
    <TextField variant="amount" keyboard="number" label={t("demo.expenseAmount")} value={expenseAmount} onChangeText={setExpenseAmount} placeholder={t("demo.expenseAmountPlaceholder")} />
    <TextField variant="underline" label={t("demo.expenseDescription")} value={expenseTitle} onChangeText={setExpenseTitle} placeholder={t("demo.expenseDescriptionPlaceholder")} />
    <ChipGroup label={t("demo.categoryOptional")} value={expenseCategory} options={categories} onValueChange={setExpenseCategory} testID="expense-category" />
    <View style={styles.expenseDetailsRow}>
      <SelectField label={t("demo.account")} value={accountId} options={expenseAccounts} onValueChange={setAccountId} compact closeLabel={t("demo.close")} />
      <TextField variant="underline" compact label={t("demo.date")} value={expenseDateInput} onChangeText={changeExpenseDate} maxLength={10}
        leading={<CalendarDays size={15} color={zipppTheme.textSecondary} strokeWidth={1.8} aria-hidden />}
        trailing={<ZipppIcon name="chevron-down" size={15} color={zipppTheme.textSecondary} />} />
    </View>
    {formError ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.entryInvalid")}</Text> : null}
    <UiButton label={t("demo.saveExpense")} size="large" disabled={localMode && (finance.busy || finance.pending)} onPress={saveExpense} />
    <Text style={styles.expenseFootnote}>{t(connectedMode ? "demo.sheetSavedExpense" : localMode ? "demo.localSavedExpense" : "demo.expenseFootnote")}</Text>
  </>;
}
