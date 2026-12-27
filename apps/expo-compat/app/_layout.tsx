import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { TamaguiProvider } from "tamagui";
import { tamaguiConfig } from "../tamagui.config";
import { startAgentBridge } from "../src/ui";

// Web dev builds expose UI SDK components to assistants; no-op on native and in production.
startAgentBridge();

export default function RootLayout() {
  return (
    <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </TamaguiProvider>
  );
}
