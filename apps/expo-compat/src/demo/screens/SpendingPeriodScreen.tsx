import { Text, View } from "react-native";
import { Tap } from "../../ui";
import { getPeriodRange, queryExpensePeriod, type PeriodKey } from "../../spending-period";
import { formatPeriodRange, money } from "../model";
import { spendingPeriodStyles as styles } from "../spending-period.styles";
import { useDemo } from "../store";

type PeriodOption = { key: PeriodKey; title: string };

function periodOptions(mode: "cycle" | "month", now: Date, language: string, t: (key: string) => string): PeriodOption[] {
  if (mode === "cycle") {
    return [0, -1, -2].map((offset, index) => ({
      key: `cycle:${offset}` as PeriodKey,
      title: t(["demo.currentCycle", "demo.previousCycle", "demo.earlierCycle"][index]),
    }));
  }
  return [0, 1, 2].map((offset) => {
    const month = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `month:${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}` as PeriodKey;
    return { key, title: month.toLocaleDateString(language === "id" ? "id-ID" : "en-GB", { month: "long", year: "numeric" }) };
  });
}

export function SpendingPeriodScreen() {
  const {
    go, language, periodPickerMode, selectedPeriodKey, setActivityPeriodKey,
    setPeriodPickerMode, setSelectedPeriodKey, state, t, goBack,
  } = useDemo();
  const now = new Date();
  const options = periodOptions(periodPickerMode, now, language, t);
  const validOptions = options.flatMap((option) => {
    const range = getPeriodRange(option.key, state.settings.cycleDay, now);
    if (!range) return [];
    const query = queryExpensePeriod(state.transactions, option.key, state.settings.cycleDay, now);
    return [{ ...option, range, query }];
  });

  return (
    <View style={styles.screen}>
      <View style={styles.modeGroup}>
        {(["cycle", "month"] as const).map((mode) => {
          const selected = periodPickerMode === mode;
          return (
            <Tap
              key={mode}
              label={t(mode === "cycle" ? "demo.paydayCycles" : "demo.calendarMonths")}
              onPress={() => setPeriodPickerMode(mode)}
              selected={selected}
              style={[styles.modeOption, selected && styles.modeOptionSelected]}
              testID={`period-mode-${mode}`}
            >
              <Text style={[styles.modeText, selected && styles.modeTextSelected]}>
                {t(mode === "cycle" ? "demo.paydayCycles" : "demo.calendarMonths")}
              </Text>
            </Tap>
          );
        })}
      </View>

      {validOptions.map((option) => {
        const selected = selectedPeriodKey === option.key;
        const rangeText = formatPeriodRange(option.range, language);
        const amountText = option.query.available ? money(option.query.total, language) : t("demo.periodAmountUnavailable");
        return (
          <Tap
            key={option.key}
            label={[option.title, rangeText, amountText, ...(selected ? [t("demo.selectedPeriod")] : [])].join(", ")}
            onPress={() => {
              setSelectedPeriodKey(option.key);
              setActivityPeriodKey(null);
              goBack();
            }}
            selected={selected}
            style={styles.periodRow}
            testID={`period-option-${option.range.startISO}-${option.range.endISO}`}
          >
            <View style={styles.periodCopy}>
              <Text style={styles.periodTitle}>{option.title}</Text>
              <Text style={styles.periodRange}>{rangeText}</Text>
            </View>
            <Text style={styles.periodStatus} numberOfLines={2}>
              {selected ? t("demo.selectedPeriod") : amountText}
            </Text>
          </Tap>
        );
      })}

      {!validOptions.length || validOptions.some((option) => !option.query.available)
        ? <Text style={styles.unavailable}>{t("demo.periodUnavailable")}</Text>
        : null}
      <Text style={styles.explanation}>{t("demo.paydayCycleDescription")}</Text>
      <Tap
        label={t("demo.paydaySetting")}
        onPress={() => go("plans")}
        style={styles.paydayButton}
        testID="period-payday-setting"
      >
        <Text style={styles.paydayButtonText}>{t("demo.paydaySetting")}</Text>
      </Tap>
      <Tap label={t("demo.cancel")} onPress={goBack} style={styles.cancelButton} testID="period-cancel">
        <Text style={styles.cancelText}>{t("demo.cancel")}</Text>
      </Tap>
    </View>
  );
}
