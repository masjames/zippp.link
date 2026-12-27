import { useCallback, useEffect, useState } from "react";
import { AppState, Linking, Platform, StyleSheet, Text, View } from "react-native";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { ZipppBrand } from "./design/ZipppBrand";
import { zipppTheme } from "./design/brand-colors";
import { createNativeAccountClient } from "./native-account-client";
import { CONNECTED_SESSION_KEY } from "./connected-session";
import { loadLedgerSetup, submitLedgerSetup, type LedgerCandidate } from "./ledger-setup-client";
import { Button, TextField } from "./ui";

export type GateReason = "signedOut" | "reconsent" | "noLedger" | "unreadable";
const GOOGLE_KEY = "zippp.dev.native-google.loopback.v1";
const secure = (key: string) => ({
  read: () => SecureStore.getItemAsync(key),
  write: (value: string) => SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }),
  remove: () => SecureStore.deleteItemAsync(key),
});

/** Map a connected ledger error code to the gate, or null when the app can render. */
/** Back to the one UI after sign-in, keeping a Space invite code if there is one. */
function returnPath(): string {
  const code = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("join");
  return code && /^[A-Za-z0-9_-]{1,200}$/.test(code) ? `/rn/demo?join=${encodeURIComponent(code)}` : "/rn/demo";
}

export function gateFor(code: string | null): GateReason | null {
  if (code === "UNAUTHORIZED" || code === "DEVICE_REVOKED" || code === "INVALID_TOKEN") return "signedOut";
  if (code === "GOOGLE_RECONSENT") return "reconsent";
  if (code === "NO_LEDGER") return "noLedger";
  if (code === "LEDGER_UNREADABLE") return "unreadable";
  return null;
}

/** Sign-in and Sheet choice inside the one app UI. Calls onReady when the ledger can load. */
export function ConnectGate({ reason, detail, t, onReady }: {
  reason: GateReason; detail: Record<string, unknown>; t: (key: string) => string; onReady: () => void;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [candidates, setCandidates] = useState<LedgerCandidate[] | null>(null);
  const [name, setName] = useState(() => t("app.connect.defaultName"));
  const [busy, setBusy] = useState(false);
  const native = Platform.OS !== "web";
  const nativeClient = native ? createNativeAccountClient(secure(CONNECTED_SESSION_KEY), Platform.OS === "ios" ? "ios" : "android", undefined, undefined, undefined, {
    storage: secure(GOOGLE_KEY),
    newVerifier: () => `${Crypto.randomUUID()}${Crypto.randomUUID()}`.replaceAll("-", ""),
    challenge: (verifier) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier),
  }) : null;

  const signIn = async () => {
    setMessage(null);
    if (!native) { window.location.assign(`/api/auth/login?next=${encodeURIComponent(returnPath())}`); return; }
    try {
      if (reason === "reconsent" || reason === "signedOut") await nativeClient!.signOut().catch(() => {});
      await Linking.openURL(await nativeClient!.beginGoogle());
      setWaiting(true);
    } catch { setMessage("app.connect.error"); }
  };
  const checkReturn = useCallback(async () => {
    if (!nativeClient) return;
    try {
      const state = await nativeClient.load();
      if (state.kind === "connected") { setWaiting(false); onReady(); }
    } catch { setMessage("app.connect.error"); }
  }, [onReady]);
  useEffect(() => {
    if (!native || reason !== "signedOut") return;
    // A browser return can remount this screen; redeem any pending handoff once.
    void checkReturn();
    const sub = AppState.addEventListener("change", (status) => { if (status === "active") void checkReturn(); });
    return () => sub.remove();
  }, [checkReturn, native, reason]);
  useEffect(() => {
    if (reason !== "noLedger") return;
    let active = true;
    void loadLedgerSetup().then((result) => {
      if (!active) return;
      if ("code" in result) setMessage("app.connect.error");
      else if (result.connected) onReady();
      else setCandidates(result.candidates);
    });
    return () => { active = false; };
  }, [reason, onReady]);

  const submit = async (body: Parameters<typeof submitLedgerSetup>[0]) => {
    if (busy) return;
    setBusy(true); setMessage(null);
    const result = await submitLedgerSetup(body);
    setBusy(false);
    if (result.ok) { onReady(); return; }
    setMessage(result.code === "SHEET_CREATE_UNCONFIRMED" ? "app.sheets.createUnconfirmed"
      : result.code === "GOOGLE_RECONSENT" ? "app.native.reconsent"
      : result.code === "SHEET_TEMPLATE_UNSUPPORTED" ? "app.native.sheetUnsupported"
      : "app.connect.error");
  };

  return (
    <View style={s.root}>
      <ZipppBrand label={t("demo.brand")} />
      {reason === "signedOut" || reason === "reconsent" ? <>
        <Text accessibilityRole="header" style={s.hero}>{t("demo.promise")}</Text>
        <Text style={s.body}>{t(reason === "reconsent" ? "app.native.reconsent" : waiting ? "app.native.googleWaiting" : "app.connect.signInBody")}</Text>
        <Button label={t("app.signin.google")} size="large" onPress={signIn} />
        {waiting ? <Button label={t("app.connect.checkSignIn")} variant="secondary" onPress={checkReturn} /> : null}
      </> : null}
      {reason === "noLedger" ? <>
        <Text accessibilityRole="header" style={s.title}>{t("app.connect.setupTitle")}</Text>
        <Text style={s.body}>{t("app.connect.setupBody")}</Text>
        {candidates === null && !message ? <Text style={s.body}>{t("app.native.checking")}</Text> : null}
        {candidates?.map((c) => <Button key={c.id} variant="secondary" label={t("app.connect.useExisting").replace("{name}", c.name)}
          disabled={busy} onPress={() => submit({ action: "attach", spreadsheetId: c.id })} />)}
        {candidates ? <>
          <TextField label={t("app.connect.nameLabel")} value={name} onChangeText={setName} maxLength={80} />
          <Text style={s.note}>{t("app.connect.createNote")}</Text>
          <Button label={t("app.connect.create")} size="large" disabled={busy || !name.trim()} onPress={() => submit({ action: "create", title: name })} />
        </> : null}
      </> : null}
      {reason === "unreadable" ? <>
        <Text accessibilityRole="alert" style={s.body}>{t("app.connect.unreadable").replace("{tab}", String(detail.tab ?? "")).replace("{row}", String(detail.row ?? ""))}</Text>
        <Button label={t("demo.connectedRefresh")} variant="secondary" onPress={onReady} />
      </> : null}
      {message ? <Text accessibilityRole="alert" style={s.error}>{t(message)}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, gap: 16, padding: 16, paddingTop: 32, width: "100%", maxWidth: 480, alignSelf: "center", backgroundColor: zipppTheme.background },
  hero: { color: zipppTheme.textPrimary, fontSize: 30, lineHeight: 36, fontWeight: "800" },
  title: { color: zipppTheme.textPrimary, fontSize: 22, lineHeight: 28, fontWeight: "800" },
  body: { color: zipppTheme.textSecondary, fontSize: 15, lineHeight: 22 },
  note: { color: zipppTheme.textSecondary, fontSize: 13, lineHeight: 18 },
  error: { color: zipppTheme.errorText, fontSize: 14, lineHeight: 20 },
});
