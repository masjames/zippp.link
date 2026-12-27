import { PrimaryAction } from "../design/components";
import { View } from "react-native";
import { idFor, type ButtonProps } from "./types";

export function Button({ label, onPress, variant = "primary", size = "default", disabled, testID }: ButtonProps) {
  return (
    <View testID={idFor(label, testID)} accessible={false} style={{ width: "100%" }}>
      <PrimaryAction label={label} disabled={disabled} secondary={variant === "secondary"} large={size === "large"}
        onPress={onPress ? () => { void onPress(); } : undefined} />
    </View>
  );
}
