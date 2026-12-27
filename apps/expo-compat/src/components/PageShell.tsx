import type { ReactNode } from "react";
import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { copy, type AppLanguage } from "../copy";
import { ZipppIcon } from "../design/ZipppIcon";
import { Tap } from "../ui";
import { ui } from "../ui/tokens";

/** Brand v3 frame for pages outside the one UI (top-up and its order pages): back to the app, title, content. */
export function PageShell({ title, language, children }: { title: string; language: AppLanguage; children: ReactNode }) {
  const router = useRouter();
  const back = copy("demo.backTo", language).replace("{screen}", copy("demo.home", language));
  return (
    <SafeAreaView style={s.page}>
      <View style={s.header}>
        <Tap label={back} testID="back" onPress={() => router.replace("/demo")} style={s.back}>
          <ZipppIcon name="arrow-left" size={20} color={ui.color.textPrimary} />
        </Tap>
        <Text accessibilityRole="header" style={s.title}>{title}</Text>
      </View>
      <ScrollView contentContainerStyle={s.content}>{children}</ScrollView>
    </SafeAreaView>
  );
}

export const pageStyles = StyleSheet.create({
  card: { gap: 12, borderWidth: 1, borderColor: ui.legacy.line, borderRadius: ui.radius.large, padding: 14, backgroundColor: ui.color.background },
  body: { color: ui.color.textSecondary, fontSize: 13, lineHeight: 20 },
  strong: { color: ui.color.textPrimary, fontSize: 15, lineHeight: 21, fontWeight: "700" },
  amount: { color: ui.color.textPrimary, fontSize: 28, lineHeight: 34, fontWeight: "700", letterSpacing: -0.5 },
  label: { color: ui.color.textSecondary, fontSize: ui.font.label, lineHeight: 17, fontWeight: "600" },
  error: { color: ui.color.errorText, fontSize: 13, lineHeight: 20 },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  status: { color: ui.color.textPrimary, fontSize: 13, lineHeight: 20, fontWeight: "600", textAlign: "center" },
});

const s = StyleSheet.create({
  page: { flex: 1, width: "100%", maxWidth: 520, alignSelf: "center", backgroundColor: ui.color.background },
  header: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12 },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { color: ui.color.textPrimary, fontSize: 17, lineHeight: 23, fontWeight: "700" },
  content: { gap: 14, paddingHorizontal: 18, paddingBottom: 28 },
});
