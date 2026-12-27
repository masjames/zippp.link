import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { copy, useAppLanguage } from "../../../src/copy";
import { SignInCard } from "../../../src/components/AccountActions";
import { PageShell, pageStyles } from "../../../src/components/PageShell";
import { Button } from "../../../src/ui";
import { money } from "../../../src/demo/model";
import { loadSession, type SessionState } from "../../../src/home-data";

type Order = { id: string; baseIdr: number; payIdr: number; state: "pending" | "claimed" | "approved" | "rejected" | "expired"; expiresAt: number };
type ScreenState = SessionState | { kind: "loading" };
type GoPay = { number: string; name: string };
function remaining(expiresAt: number): string {
  const ms = expiresAt - Date.now();
  if (ms <= 0) return "0:00";
  return `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
}

export default function GoPayOrderScreen() {
  const language = useAppLanguage();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [session, setSession] = useState<ScreenState>({ kind: "loading" });
  const [order, setOrder] = useState<Order | null>(null);
  const [gopay, setGopay] = useState<GoPay | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let polling: ReturnType<typeof setInterval> | undefined;
    let clock: ReturnType<typeof setInterval> | undefined;
    const load = async () => {
      if (!id || controller.signal.aborted) return;
      try {
        const response = await fetch(`/api/topup/orders/${encodeURIComponent(id)}`, { cache: "no-store", signal: controller.signal });
        const data = await response.json() as { ok?: boolean; error?: string; order?: Order; gopay?: GoPay };
        if (data.ok && data.order) { setOrder(data.order); setGopay(data.gopay || null); setError(null); }
        else setError(data.error || copy("app.error.failed", language));
      } catch { if (!controller.signal.aborted) setError(copy("app.error.network", language)); }
    };
    void loadSession((url, init) => fetch(url, init), controller.signal).then((value) => {
      setSession(value);
      if (value.kind !== "signedIn" || !id) return;
      void load();
      polling = setInterval(() => void load(), 5000);
      clock = setInterval(() => setTick((n) => n + 1), 1000);
    });
    return () => { controller.abort(); clearInterval(polling); clearInterval(clock); };
  }, [id, language]);

  async function action(kind: "claim" | "cancel") {
    if (busy || !order || order.state !== "pending" && !(kind === "cancel" && order.state === "claimed")) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/topup/orders/${encodeURIComponent(id || "")}/${kind}`, { method: "POST" });
      const data = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || data.ok === false) { setError(data.error || copy("app.error.failed", language)); return; }
      if (kind === "cancel") router.replace("/topup");
      else {
        const refreshed = await fetch(`/api/topup/orders/${encodeURIComponent(id || "")}`, { cache: "no-store" });
        const result = await refreshed.json() as { ok?: boolean; order?: Order; gopay?: GoPay; error?: string };
        if (result.ok && result.order) { setOrder(result.order); setGopay(result.gopay || null); }
        else setError(result.error || copy("app.error.failed", language));
      }
    } catch { setError(copy("app.error.network", language)); }
    finally { setBusy(false); }
  }
  void tick;
  const statusKey = order?.state === "approved" ? "app.order.approved" : order?.state === "rejected" ? "app.order.rejected" : order?.state === "expired" ? "app.order.expired" : order?.state === "claimed" ? "app.order.claimed" : "app.order.waiting";
  const t = (key: string) => copy(key, language);
  return <PageShell title={t("app.topup.title")} language={language}>
    {session.kind === "loading" ? <Text style={pageStyles.body}>{t("app.home.loading")}</Text> : null}
    {session.kind === "signedOut" ? <SignInCard language={language} /> : null}
    {session.kind === "error" ? <Text accessibilityRole="alert" style={pageStyles.error}>{t("app.error.failed")}</Text> : null}
    {session.kind === "signedIn" && order ? <View style={pageStyles.card}>
      <Text style={pageStyles.strong}>{t("app.order.payTo")}</Text>
      <Text selectable style={pageStyles.amount}>{gopay?.number}</Text>
      <Text style={pageStyles.body}>{gopay?.name}</Text>
      <Text style={pageStyles.label}>{t("app.order.amount")}</Text>
      <Text selectable style={pageStyles.amount}>{money(order.payIdr, language)}</Text>
      {order.state === "pending" ? <Text style={pageStyles.body}>{t("app.order.expiresIn").replace("{time}", remaining(order.expiresAt))}</Text> : null}
      <Text accessibilityLiveRegion="polite" style={pageStyles.status}>{t(statusKey)}</Text>
      {order.state === "pending" ? <Button label={t("app.order.paid")} size="large" disabled={busy} onPress={() => action("claim")} /> : null}
      {order.state === "pending" || order.state === "claimed" ? <Button variant="secondary" label={t("app.order.cancel")} disabled={busy} onPress={() => action("cancel")} /> : null}
      {error ? <Text accessibilityRole="alert" style={pageStyles.error}>{error}</Text> : null}
    </View> : null}
    {session.kind === "signedIn" && !order ? <Text style={error ? pageStyles.error : pageStyles.body}>{error || t("app.order.waiting")}</Text> : null}
  </PageShell>;
}
