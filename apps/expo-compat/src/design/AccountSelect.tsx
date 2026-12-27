import type { ReactNode } from "react";

export type AccountSelectProps = {
  label: string;
  value: string;
  items: { value: string; label: string }[];
  disabled?: boolean;
  onValueChange: (id: string) => void;
  fallback: ReactNode;
};

export function AccountSelect({ fallback }: AccountSelectProps) {
  return fallback;
}
