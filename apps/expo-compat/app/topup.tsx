import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { copy, useAppLanguage } from "../src/copy";
import { SignInCard } from "../src/components/AccountActions";
import { PageShell, pageStyles } from "../src/components/PageShell";
import { Button, Choice, TextField } from "../src/ui";
import { money } from "../src/demo/model";
import { loadSession, type SessionState } from "../src/home-data";

type PaddleSettings = { configured: boolean; clientToken: string; priceId: string; env: string; credits: number; usd: number };
type TopUpConfig = { ok: boolean; region: "id" | "intl"; gopay: boolean; qris: boolean; minIdr: number; maxIdr: number; idrPerCredit: number; presets: number[]; inviteMismatch: string | null; paddle: PaddleSettings };
type State = SessionState | { kind: "loading" };
type PaddleCheckout = { Environment: { set(env: string): void }; Initialize(options: { token: string }): void; Checkout: { open(options: { items: { priceId: string; quantity: number }[]; customData: { google_user_id: string } }): void } };
declare global { interface Window { Paddle?: PaddleCheckout } }
export default function TopUpScreen() {
  const language = useAppLanguage();
  const router = useRouter();
  const [session, setSession] = useState<State>({ kind: "loading" });
  const [config, setConfig] = useState<TopUpConfig | null>(null);
  const [amountText, setAmountText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<"gopay" | "qris">("gopay");
  const amount = Number(amountText);
  const presets = config
    ? config.minIdr < (config.presets[0] ?? config.minIdr)
      ? [config.minIdr, ...config.presets]
      : config.presets
    : [];
  const valid = Boolean(config && Number.isFinite(amount) && Number.isInteger(amount) && amount >= config.minIdr && amount <= config.maxIdr && amount % 1000 === 0);

  useEffect(() => {
    const controller = new AbortController();
    void loadSession((url, init) => fetch(url, init), controller.signal).then(async (value) => {
      setSession(value);
      if (value.kind !== "signedIn") return;
      try {
        const response = await fetch("/api/topup/config", { cache: "no-store", signal: controller.signal });
        const data = await response.json() as TopUpConfig;
        if (!response.ok || !data.ok) throw new Error(copy("app.error.failed", language));
        setConfig(data);
        setAmountText(String(data.region === "id"
          ? data.minIdr < (data.presets[0] ?? data.minIdr) ? data.minIdr : (data.presets[1] ?? data.minIdr)
          : ""));
        setMethod(data.qris ? "qris" : "gopay");
      } catch {
        if (!controller.signal.aborted) setError(copy("app.error.network", language));
      }
    });
    return () => controller.abort();
  }, [language]);

  useEffect(() => {
    if (session.kind !== "signedIn" || config?.region !== "intl" || !config.paddle.configured || typeof document === "undefined") return;
    const script = document.createElement("script");
    script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    script.onload = () => {
      const paddle = window.Paddle;
      if (!paddle) return;
      if (config.paddle.env === "sandbox") paddle.Environment.set("sandbox");
      paddle.Initialize({ token: config.paddle.clientToken });
    };
    document.body.appendChild(script);
    return () => script.remove();
  }, [session.kind, config]);

  async function createOrder(method: "gopay" | "qris") {
    if (session.kind !== "signedIn" || !config || config.region !== "id" || !valid || busy || !(method === "qris" ? config.qris : config.gopay)) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(method === "qris" ? "/api/topup/qris" : "/api/topup/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(method === "qris" ? { amountIdr: amount } : { baseIdr: amount }),
      });
      const data = await response.json() as { ok?: boolean; error?: string; order?: { id?: string; checkoutUrl?: string } };
      if (!response.ok || !data.ok || !data.order?.id) {
        setError(data.error || copy("app.error.failed", language));
        return;
      }
      router.push(method === "qris"
        ? `/topup/qris/${encodeURIComponent(data.order.id)}`
        : `/topup/order/${encodeURIComponent(data.order.id)}`);
    } catch {
      setError(copy("app.error.network", language));
    } finally {
      setBusy(false);
    }
  }
  function buyPaddle() {
    if (session.kind !== "signedIn" || !config || config.region !== "intl" || !config.paddle.configured || typeof window === "undefined") return;
    const paddle = window.Paddle;
    if (!paddle) {
      setError(copy("app.topup.checkoutLoading", language));
      return;
    }
    paddle.Checkout.open({
      items: [{ priceId: config.paddle.priceId, quantity: 1 }],
      customData: { google_user_id: session.userId },
    });
  }

  const t = (key: string) => copy(key, language);
  const credits = Math.floor((Number.isFinite(amount) ? amount : 0) / (config?.idrPerCredit || 1));
  return (
    <PageShell title={t("app.topup.title")} language={language}>
      {session.kind === "loading" ? <Text style={pageStyles.body}>{t("app.home.loading")}</Text> : null}
      {session.kind === "signedOut" ? <SignInCard language={language} /> : null}
      {session.kind === "error" ? <Text accessibilityRole="alert" style={pageStyles.error}>{t("app.error.failed")}</Text> : null}
      {session.kind === "signedIn" && !config ? <Text style={error ? pageStyles.error : pageStyles.body}>{error || t("app.home.loading")}</Text> : null}
      {session.kind === "signedIn" && config?.region === "id" ? <View style={pageStyles.card}>
        <Text style={pageStyles.strong}>{t("app.topup.choose")}</Text>
        {config.inviteMismatch ? <Text style={pageStyles.body}>{t("app.invite.mismatch").replace("{email}", config.inviteMismatch)}</Text> : null}
        <Text style={pageStyles.body}>{t(config.qris ? "app.topup.qris.methods" : "app.topup.gopay.methods")}</Text>
        <View style={pageStyles.choices}>{presets.map((preset) =>
          <Choice key={preset} label={money(preset, language)} testID={`preset-${preset}`} selected={amount === preset} onPress={() => setAmountText(String(preset))} />)}</View>
        <TextField label={t("app.topup.custom")} value={amountText} onChangeText={setAmountText} keyboard="number" />
        <Text style={pageStyles.body}>{t("app.credits.balance").replace("{count}", String(credits))}</Text>
        {error ? <Text accessibilityRole="alert" style={pageStyles.error}>{error}</Text> : null}
        {config.qris || config.gopay
          ? <Button label={t(method === "qris" ? "app.topup.qris.pay" : "app.topup.create")} size="large" disabled={!valid || busy} onPress={() => createOrder(method)} />
          : <Text style={pageStyles.body}>{t("app.topup.unavailable")}</Text>}
      </View> : null}
      {session.kind === "signedIn" && config?.region === "intl" ? <View style={pageStyles.card}>
        <Text style={pageStyles.strong}>{t("app.topup.packBody").replace("{credits}", String(config.paddle.credits)).replace("{usd}", String(config.paddle.usd))}</Text>
        {error ? <Text accessibilityRole="alert" style={pageStyles.error}>{error}</Text> : null}
        {config.paddle.configured
          ? <Button label={t("app.topup.buy").replace("{credits}", String(config.paddle.credits))} size="large" onPress={buyPaddle} />
          : <Text style={pageStyles.body}>{t("app.topup.unavailable")}</Text>}
      </View> : null}
    </PageShell>
  );
}
