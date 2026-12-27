/**
 * ZIPPP UI contract. Screens import only from "src/ui". Each component has one
 * props type shared by its native file (React Native) and its .web.tsx file
 * (Vercel Labs UI SDK, agent-readable). Keep props small and literal so an
 * agent can create, edit and test screens with few tokens:
 * - `label` is the visible text AND the accessible name (agents target it).
 * - `testID` is optional; default is derived from the label.
 */
import type { ComponentType, ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";

export type ButtonProps = {
  label: string;
  onPress?: () => void | Promise<unknown>;
  variant?: "primary" | "secondary";
  size?: "default" | "large";
  disabled?: boolean;
  testID?: string;
};

export type TextFieldProps = {
  label: string;
  value: string;
  onChangeText: (next: string) => void;
  keyboard?: "text" | "number";
  placeholder?: string;
  compact?: boolean;
  secure?: boolean;
  maxLength?: number;
  /** boxed (default): bordered box. underline: bottom rule only. amount: large centered number. */
  variant?: "boxed" | "underline" | "amount";
  /** Small icons inside the control (underline variant), e.g. a calendar and a chevron. */
  leading?: ReactNode;
  trailing?: ReactNode;
  testID?: string;
};

export type ChoiceProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
};

export type SelectOption = { value: string; label: string };
export type SelectFieldProps = {
  label: string;
  value: string;
  options: SelectOption[];
  onValueChange: (next: string) => void;
  disabled?: boolean;
  compact?: boolean;
  closeLabel: string;
  testID?: string;
};

/**
 * A pressable area with designed content (cards, rows, icon buttons). `label` is its
 * accessible name, so agents and tests target it even when the content is an icon or a number.
 * `style` holds the visual design; layout keys (flex, width, margins) also apply on web.
 */
export type TapProps = {
  label: string;
  onPress?: () => void | Promise<unknown>;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  selected?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  hitSlop?: number;
  testID?: string;
};

export type IconComponent = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
export type ChipOption = { value: string; label: string; icon?: IconComponent };
/** One choice from a few chips with optional icons (radio group). */
export type ChipGroupProps = {
  label: string;
  value: string;
  options: ChipOption[];
  onValueChange: (next: string) => void;
  testID?: string;
};

/** A row someone can check or uncheck, with an optional detail line (for example, statement rows to import). */
export type CheckRowProps = {
  label: string;
  detail?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  testID?: string;
};

export const idFor = (label: string, testID?: string) =>
  testID ?? label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
