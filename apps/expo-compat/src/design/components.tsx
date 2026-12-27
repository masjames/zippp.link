import type { ComponentProps, ReactNode } from "react";
import { Text as NativeText } from "react-native";
import { Button, Text, XStack, YStack } from "tamagui";
import { zipppTheme } from "./brand-colors";

export function ScreenFrame({
  children,
  style,
}: {
  children: ReactNode;
  style?: ComponentProps<typeof YStack>["style"];
}) {
  return (
    <YStack
      style={
        style ?? {
          flex: 1,
          width: "100%",
          maxWidth: 400,
          alignSelf: "center",
          backgroundColor: zipppTheme.background,
          paddingHorizontal: 16,
          paddingVertical: 12,
        }
      }
    >
      {children}
    </YStack>
  );
}

export function ScreenTitle({
  title,
  eyebrow,
}: {
  title: string;
  eyebrow?: string;
}) {
  return (
    <YStack gap={4}>
      {eyebrow ? (
        <Text color={zipppTheme.textSecondary} fontSize={11} fontWeight="600" letterSpacing={1}>
          {eyebrow}
        </Text>
      ) : null}
      <Text color={zipppTheme.textPrimary} fontSize={20} fontWeight="700" lineHeight={26}>
        {title}
      </Text>
    </YStack>
  );
}

export function SectionCard({
  children,
  title,
}: {
  children: ReactNode;
  title?: string;
}) {
  return (
    <YStack
      gap={12}
      style={{
        padding: 12,
        borderWidth: 1,
        borderColor: zipppTheme.borderDecorative,
        borderRadius: 12,
        backgroundColor: zipppTheme.background,
      }}
    >
      {title ? (
        <NativeText accessibilityRole="header" style={{ color: zipppTheme.textPrimary, fontSize: 15, fontWeight: "600", lineHeight: 20 }}>
          {title}
        </NativeText>
      ) : null}
      {children}
    </YStack>
  );
}

export function BodyText({ children }: { children: ReactNode }) {
  return (
    <NativeText style={{ color: zipppTheme.textSecondary, fontSize: 14, lineHeight: 22 }}>
      {children}
    </NativeText>
  );
}

export function PrimaryAction({
  disabled,
  label,
  onPress,
  secondary = false,
  large = false,
}: {
  disabled?: boolean;
  label: string;
  onPress?: () => void;
  secondary?: boolean;
  large?: boolean;
}) {
  return (
    <Button
      disabled={disabled}
      onPress={onPress}
      borderColor={{ default: disabled || secondary ? zipppTheme.borderControl : zipppTheme.actionBackground, "focus-visible": zipppTheme.focusRing }}
      backgroundColor={{
        default: secondary ? zipppTheme.background : zipppTheme.actionBackground,
        press: secondary ? zipppTheme.surface : zipppTheme.actionPressed,
        disabled: zipppTheme.surface,
      }}
      outlineColor={{ "focus-visible": zipppTheme.focusRing }}
      outlineStyle={{ "focus-visible": "solid" }}
      outlineWidth={{ "focus-visible": 2 }}
      outlineOffset={{ "focus-visible": 2 }}
      style={{
        width: "100%",
        height: large ? 48 : 43,
        flexGrow: 0,
        flexShrink: 0,
        borderWidth: 1,
        borderRadius: large ? 12 : 7,
        paddingHorizontal: 12,
        paddingVertical: 0,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <NativeText
        style={{
          color: disabled ? zipppTheme.textSecondary : secondary ? zipppTheme.textPrimary : zipppTheme.actionForeground,
          fontSize: 14,
          fontWeight: "600",
          lineHeight: 18,
          textAlign: "center",
        }}
      >
        {label}
      </NativeText>
    </Button>
  );
}

export function ChoiceRow({ children }: { children: ReactNode }) {
  return <XStack flexWrap="wrap" gap={7}>{children}</XStack>;
}
