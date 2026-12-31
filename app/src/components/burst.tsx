import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

const COLORS = ['#E4572E', '#F2B441', '#2E9C86', '#5B7BD5', '#E58FB1'];

/** Confetti thrown out from the middle of its parent, once. Give it a new `key` to throw again. */
export function Burst({ reach = 46, count = 14 }: { reach?: number; count?: number }) {
  const still = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 760, easing: Easing.out(Easing.cubic) });
  }, [t]);
  if (still) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.middle]}>
      {Array.from({ length: count }, (_, i) => (
        <Bit key={i} t={t} angle={((i + (i % 2) * 0.3) / count) * Math.PI * 2} far={reach * (0.72 + ((i * 7) % 5) * 0.09)} color={COLORS[i % COLORS.length]} long={i % 3 === 0} />
      ))}
    </View>
  );
}

function Bit({ t, angle, far, color, long }: { t: SharedValue<number>; angle: number; far: number; color: string; long: boolean }) {
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.6 ? 1 : (1 - t.value) / 0.4,
    transform: [
      { translateX: Math.cos(angle) * far * t.value },
      { translateY: Math.sin(angle) * far * t.value + 14 * t.value * t.value },
      { rotate: `${angle + t.value * 4}rad` },
      { scale: 1 - t.value * 0.45 },
    ],
  }));
  return <Animated.View style={[styles.bit, { backgroundColor: color, width: long ? 10 : 6, height: long ? 4 : 6 }, style]} />;
}

const styles = StyleSheet.create({
  middle: { alignItems: 'center', justifyContent: 'center' },
  bit: { position: 'absolute', borderRadius: 3 },
});
