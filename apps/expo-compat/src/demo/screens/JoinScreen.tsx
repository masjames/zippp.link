import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Button as UiButton } from "../../ui";
import { spaceClient } from "../../space-client";
import { styles } from "../styles";
import { useDemo } from "../store";

type Phase = "loading" | "ready" | "joining" | "joined" | "invalid" | "missing" | "mismatch" | "signedOut" | "error";
const MESSAGES: Partial<Record<Phase, string>> = {
  missing: "app.space.join.missingCode", invalid: "app.space.join.invalid", mismatch: "app.space.join.emailMismatch",
  signedOut: "app.space.join.error", error: "app.space.join.error",
};

/** Accept a Space invite. The code arrives as /rn/join?code=… and is carried to /demo?join=…. */
export function JoinScreen() {
  const { go, joinCode, setJoinCode, t } = useDemo();
  const [phase, setPhase] = useState<Phase>(joinCode ? "loading" : "missing");
  const [spaceName, setSpaceName] = useState("");
  useEffect(() => {
    if (!joinCode) { setPhase("missing"); return; }
    let live = true;
    setPhase("loading");
    spaceClient.previewInvite(joinCode).then((preview) => {
      if (!live) return;
      const name = (preview.space as { display_name?: string } | undefined)?.display_name;
      if (preview.ok !== true || !name) { setPhase("invalid"); return; }
      setSpaceName(name); setPhase("ready");
    }).catch(() => { if (live) setPhase("error"); });
    return () => { live = false; };
  }, [joinCode]);

  const join = async () => {
    if (phase !== "ready" || !joinCode) return;
    setPhase("joining");
    try {
      const { status, body } = await spaceClient.join(joinCode);
      if (status === 401) { setPhase("signedOut"); return; }
      if (status >= 400 || body.ok !== true) {
        setPhase(body.code === "INVITE_EMAIL_MISMATCH" ? "mismatch" : body.code === "INVALID_INVITE" || body.code === "SPACE_NOT_FOUND" ? "invalid" : "error");
        return;
      }
      setSpaceName((body.space as { display_name?: string } | undefined)?.display_name ?? spaceName);
      setPhase("joined");
    } catch { setPhase("error"); }
  };
  const message = MESSAGES[phase];
  const named = (key: string) => t(key).replace("{name}", spaceName);
  return <>
    {phase === "loading" || phase === "joining" ? <Text style={styles.body}>{t(phase === "joining" ? "app.space.join.busy" : "app.space.join.loading")}</Text> : null}
    {message ? <Text accessibilityRole="alert" style={styles.errorText}>{t(message)}</Text> : null}
    {phase === "ready" ? <View style={styles.cycleCard}>
      <Text style={styles.body}>{named("app.space.join.invited")}</Text>
      <UiButton label={t("app.space.join.button")} onPress={join} />
    </View> : null}
    {phase === "joined" ? <View style={styles.cycleCard}>
      <Text style={styles.body}>{named("app.space.join.success")}</Text>
      <UiButton label={t("app.space.join.open")} onPress={() => { setJoinCode(null); go("spaces"); }} />
    </View> : null}
  </>;
}
