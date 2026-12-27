import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { copy, type AppLanguage } from "./copy";
import { type DemoAccount } from "./demo-api";
import { BodyText, SectionCard } from "./design/components";
import { Button, CheckRow, SelectField } from "./ui";
import { zipppTheme } from "./design/brand-colors";
import { pickStatement } from "./pick-statement";
import { type StatementPreview } from "./statement-types";
import { type useLocalFinance } from "./use-local-finance";

export function StatementImport({ finance, accounts, language, accountLabel, formatAmount }: {
  finance: ReturnType<typeof useLocalFinance>;
  accounts: DemoAccount[];
  language: AppLanguage;
  accountLabel: (name: string) => string;
  formatAmount: (amount: number) => string;
}) {
  const [open, setOpen] = useState(false);
  const [destination, setDestination] = useState(accounts[0]?.id ?? "");
  const [preview, setPreview] = useState<StatementPreview | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState<"readFailed" | "saveFailed" | null>(null);
  const mounted = useRef(true);
  const choosingFile = useRef(false);
  const account = accounts.find((item) => item.id === destination) ?? accounts[0];
  const disabled = working || finance.busy || finance.pending;
  const t = (key: string) => copy(`demo.statement.${key}`, language);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  function clearReview() {
    setPreview(null);
    setSelected([]);
    setNotice(null);
  }

  function changeDestination(id: string) {
    if (id === account?.id || disabled) return;
    setDestination(id);
    clearReview();
  }

  async function chooseFile() {
    if (!account || choosingFile.current) return;
    choosingFile.current = true;
    setWorking(true);
    try {
      const file = await pickStatement();
      if (!file || !mounted.current) return;
      clearReview();
      const result = await finance.previewStatement({ ...file, accountId: account.id });
      if (mounted.current) {
        setPreview(result);
        if (!result) setNotice("readFailed");
      }
    } catch {
      if (mounted.current) {
        clearReview();
        setNotice("readFailed");
      }
    } finally {
      choosingFile.current = false;
      if (mounted.current) setWorking(false);
    }
  }

  async function confirm() {
    if (!preview || !selected.length) return;
    const saved = await finance.run({ type: "statement.import", input: { previewId: preview.id, selected } });
    if (!mounted.current) return;
    clearReview();
    if (!saved) setNotice("saveFailed");
  }

  if (!open) return <Button variant="secondary" label={t("open")} disabled={disabled || !account} onPress={() => setOpen(true)} />;
  return (
    <SectionCard title={t("open")}>
      <BodyText>{t("format")}</BodyText>
      <SelectField label={t("destination")} value={account?.id ?? ""} disabled={disabled} onValueChange={changeDestination} closeLabel={t("close")}
        options={accounts.map((item) => ({ value: item.id, label: accountLabel(item.name) }))} />
      <Button variant="secondary" label={t(working ? "reading" : "choose")} disabled={disabled || !account} onPress={chooseFile} />
      {preview ? <>
        <Text accessibilityRole="header" style={styles.title}>{t("review")}</Text>
        <BodyText>{t("reviewHint")}</BodyText>
        {preview.invalidRows.length ? <BodyText>{t("invalid").replace("{rows}", preview.invalidRows.join(", "))}</BodyText> : null}
        {!preview.rows.some((row) => !row.duplicate) ? <BodyText>{t("empty")}</BodyText> : null}
        {preview.rows.map((row) => {
          const amount = `${row.kind === "expense" ? "−" : "+"}${formatAmount(row.amount)}`;
          const detail = [row.date, amount, row.category].filter(Boolean).join(" · ");
          if (row.duplicate) return (
            <View key={row.index} style={styles.row}>
              <Text style={styles.title}>{row.title}</Text><Text style={styles.detail}>{detail}</Text><Text style={styles.detail}>{t("duplicate")}</Text>
            </View>
          );
          return <CheckRow key={row.index} label={row.title} detail={detail} testID={`statement-row-${row.index}`} disabled={disabled}
            checked={selected.includes(row.index)}
            onChange={(next) => setSelected((previous) => next ? [...previous, row.index] : previous.filter((index) => index !== row.index))} />;
        })}
        <Button label={t("confirm").replace("{count}", String(selected.length))} disabled={disabled || selected.length === 0} onPress={confirm} />
      </> : null}
      {notice && !(notice === "saveFailed" && finance.pending)
        ? <Text aria-live="polite" style={styles.detail}>{t(notice)}</Text> : null}
      <Button variant="secondary" label={t("close")} disabled={working || finance.busy} onPress={() => { clearReview(); setOpen(false); }} />
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  row: { padding: 12, minHeight: 44, borderWidth: 1, borderRadius: 10, borderColor: zipppTheme.borderDecorative, gap: 2 },
  title: { color: zipppTheme.textPrimary, fontSize: 14, fontWeight: "600" },
  detail: { color: zipppTheme.textSecondary, fontSize: 14, lineHeight: 20 },
});
