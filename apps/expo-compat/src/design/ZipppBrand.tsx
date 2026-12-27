import { StyleSheet, Text, View } from "react-native";
import { zipppColors } from "../../tamagui.config";

export function ZipppBrand({ label }: { label: string }) {
  return (
    <View style={styles.brand}>
      <View accessible={false} style={styles.mark}>
        <View style={styles.backCard} />
        <View style={styles.cardEdge} />
        <View style={styles.frontCard} />
      </View>
      <Text style={styles.wordmark}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 3 },
  mark: { width: 51, height: 47, position: "relative" },
  backCard: {
    position: "absolute",
    left: 1,
    top: 8,
    width: 39,
    height: 26,
    borderRadius: 8,
    backgroundColor: zipppColors.sageStrong,
    transform: [{ rotate: "-19deg" }],
  },
  cardEdge: {
    position: "absolute",
    left: 9,
    top: 13,
    width: 40,
    height: 27,
    borderRadius: 8,
    backgroundColor: zipppColors.paper,
    transform: [{ rotate: "-19deg" }],
  },
  frontCard: {
    position: "absolute",
    left: 12,
    top: 17,
    width: 40,
    height: 27,
    borderRadius: 8,
    backgroundColor: zipppColors.terracotta,
    transform: [{ rotate: "-19deg" }],
  },
  wordmark: {
    color: zipppColors.ink,
    fontSize: 29,
    lineHeight: 35,
    fontWeight: "800",
    letterSpacing: -1.5,
  },
});
