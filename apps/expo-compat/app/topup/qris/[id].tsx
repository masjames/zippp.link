import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { copy, useAppLanguage } from "../../../src/copy";
import { SignInCard } from "../../../src/components/AccountActions";
import { PageShell, pageStyles } from "../../../src/components/PageShell";
import { Button } from "../../../src/ui";
import { money } from "../../../src/demo/model";
import { loadSession, type SessionState } from "../../../src/home-data";

type Order = { id: string; amount: number; credits: number; status: "pending" | "succeeded" | "failed" | "expired" | "canceled"; expiresAt: number; checkoutUrl: string };
type ScreenState = SessionState | { kind: "loading" };

export default function QrisStatusScreen() {
  const language = useAppLanguage();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [session, setSession] = useState<ScreenState>({ kind: "loading" });
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void loadSession((url, init) => fetch(url, init), controller.signal).then((value) => {
      setSession(value);
      if (value.kind !== "signedIn" || !id) return;
      const load = async () => {
        try {
          const response = await fetch(`/api/topup/qris/${encodeURIComponent(id)}`, { cache: "no-store", signal: controller.signal });
          const data = await response.json() as { ok?: boolean; error?: string; order?: Order };
          if (data.ok && data.order) { setOrder(data.order); setError(null); }
          else setError(data.error || copy("app.error.failed", language));
        } catch { if (!controller.signal.aborted) setError(copy("app.error.network", language)); }
      };
      void load();
      const interval = setInterval(() => void load(), 3000);
      controller.signal.addEventListener("abort", () => clearInterval(interval), { once: true });
    });
    return () => controller.abort();
  }, [id, language]);

  const settled = order?.status === "succeeded";
  const dead = order?.status === "expired" || order?.status === "failed" || order?.status === "canceled";
  const t = (key: string) => copy(key, language);
  return <PageShell title={t("app.topup.title")} language={language}>
    {session.kind === "loading" ? <Text style={pageStyles.body}>{t("app.home.loading")}</Text> : null}
    {session.kind === "signedOut" ? <SignInCard language={language} /> : null}
    {session.kind === "error" ? <Text accessibilityRole="alert" style={pageStyles.error}>{t("app.error.failed")}</Text> : null}
    {session.kind === "signedIn" && order ? <View style={pageStyles.card}>
      <Text accessibilityLiveRegion="polite" style={pageStyles.strong}>{t(settled ? "app.qris.paid" : dead ? "app.qris.expired" : "app.qris.waiting")}</Text>
      <Text style={pageStyles.amount}>{money(order.amount, language)}</Text>
      {settled ? <Text style={pageStyles.body}>{t("app.qris.credits").replace("{count}", String(order.credits))}</Text> : null}
      {!settled && !dead ? <Button label={t("app.qris.open")} size="large" onPress={() => { if (typeof window !== "undefined") window.location.assign(order.checkoutUrl); }} /> : null}
      <Button variant="secondary" label={t(settled ? "app.qris.backSnap" : "app.qris.backTopup")} onPress={() => router.replace(settled ? "/demo" : "/topup")} />
    </View> : null}
    {session.kind === "signedIn" && !order ? <Text style={error ? pageStyles.error : pageStyles.body}>{error || t("app.qris.waiting")}</Text> : null}
  </PageShell>;
}
