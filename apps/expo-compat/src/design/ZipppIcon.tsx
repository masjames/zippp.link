import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpFromLine,
  Calendar,
  ChevronDown,
  ChevronRight,
  Home,
  ScanLine,
} from "lucide-react-native";

export type ZipppIconName = "home" | "scan" | "calendar" | "wallet-in" | "wallet-out" | "arrow" | "arrow-left" | "chevron-down" | "chevron-right";

const icons = {
  home: Home,
  scan: ScanLine,
  calendar: Calendar,
  "wallet-in": ArrowDownToLine,
  "wallet-out": ArrowUpFromLine,
  arrow: ArrowRight,
  "arrow-left": ArrowLeft,
  "chevron-down": ChevronDown,
  "chevron-right": ChevronRight,
} satisfies Record<ZipppIconName, typeof Home>;

export function ZipppIcon({
  color = "#6f6f6f",
  name,
  size = 20,
}: {
  color?: string;
  name: ZipppIconName;
  size?: number;
}) {
  const Icon = icons[name];
  return (
    <Icon
      width={size}
      height={size}
      color={color}
      strokeWidth={1.8}
      aria-hidden
    />
  );
}
