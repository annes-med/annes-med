import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

/** Heights of the bars of a sound, the same on every drawing. */
export const waveAt = (i: number) => 0.34 + 0.66 * Math.abs(Math.sin(i * 1.27) * Math.cos(i * 0.41 + 0.6));

const SETS = [620, 830, 1070];

/** The bars of a sound that is playing; flat and quiet when it is not. */
export function Wave({ on, bars, height, tint }: { on: boolean; bars: number; height: number; tint: string }) {
  return (
    <View style={{ height, alignSelf: 'stretch' }} pointerEvents="none" aria-hidden>
      {SETS.map((ms, set) => (
        <Set key={ms} on={on} ms={ms}>
          {Array.from({ length: bars }, (_, i) => (
            <View key={i} style={{ width: 3, borderRadius: 2, height: height * waveAt(i), backgroundColor: i % SETS.length === set ? tint : 'transparent' }} />
          ))}
        </Set>
      ))}
    </View>
  );
}

/** Every third bar moves together: three moving layers, however many bars there are. */
function Set({ on, ms, children }: { on: boolean; ms: number; children: React.ReactNode }) {
  const still = useReducedMotion();
  const v = useSharedValue(0.16);
  useEffect(() => {
    v.value = !on ? withTiming(0.16, { duration: 260 }) : still ? 0.7 : withRepeat(withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [v, on, ms, still]);
  const style = useAnimatedStyle(() => ({ opacity: 0.45 + v.value * 0.55, transform: [{ scaleY: v.value }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, styles.set, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  set: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
