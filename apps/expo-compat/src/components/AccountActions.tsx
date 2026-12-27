import { Platform, Text, View } from "react-native";
import { copy, type AppLanguage } from "../copy";
import { Button } from "../ui";
import { pageStyles } from "./PageShell";

/** Signed out on a web page: sign in with Google and come back to the same page. */
export function SignInCard({ language }: { language: AppLanguage }) {
  return (
    <View style={pageStyles.card}>
      <Text style={pageStyles.body}>{copy("app.signin.title", language)}</Text>
      <Button label={copy("app.signin.google", language)} onPress={() => {
        if (Platform.OS !== "web") return;
        const back = `/rn${window.location.pathname.replace(/^\/rn/, "")}${window.location.search}`;
        window.location.assign(`/api/auth/login?next=${encodeURIComponent(back)}`);
      }} />
    </View>
  );
}
