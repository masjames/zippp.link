import { useEffect, useState } from "react";
import { AccessibilityInfo, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import LottieView, { type AnimationObject } from "lottie-react-native";

/** null until the OS answers, so nothing plays before we know motion is allowed. */
export function useReduceMotion() {
  const [reduce, setReduce] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => live && setReduce(on), () => live && setReduce(true));
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (on) => setReduce(on));
    return () => { live = false; sub.remove(); };
  }, []);
  return reduce;
}

/**
 * Decorative Lottie. With reduce motion on (or still unknown) it shows the resting frame:
 * `restProgress` 0 for looping ambience, 1 for play-once entrances that end in the normal pose.
 */
export function ZipppLottie({ source, loop = false, restProgress = 1, style }: {
  source: AnimationObject;
  loop?: boolean;
  restProgress?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduce = useReduceMotion();
  const animate = reduce === false;
  return (
    <View style={style} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      <LottieView
        key={animate ? "play" : "rest"}
        source={source}
        autoPlay={animate}
        loop={animate && loop}
        progress={animate ? undefined : restProgress}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
