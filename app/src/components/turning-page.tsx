import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

const SHEEN = 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.5) 45%, rgba(255,255,255,0.16) 60%, rgba(255,255,255,0))';

/** A page that swings in like a glass door, from the side it lives on, with light passing over it. Give it a `key` for each page. */
export function TurningPage({ from, children }: { /** 1 from the left, -1 from the right, 0 for none. */ from: number; children: ReactNode }) {
  const still = useReducedMotion() || from === 0;
  const turn = useSharedValue(still ? 1 : 0);
  const light = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    turn.value = withSpring(1, { damping: 19, stiffness: 170, mass: 0.9 });
    light.value = withTiming(1, { duration: 620, easing: Easing.out(Easing.quad) });
  }, [turn, light]);

  const page = useAnimatedStyle(() => {
    const left = 1 - turn.value;
    return {
      opacity: Math.min(1, 0.15 + turn.value * 1.4),
      transform: [{ perspective: 900 }, { translateX: -from * left * 150 }, { rotateY: `${-from * left * 58}deg` }, { scale: 1 - Math.abs(left) * 0.14 }],
    };
  });
  const sheen = useAnimatedStyle(() => ({
    opacity: light.value >= 1 ? 0 : 1 - light.value * 0.6,
    transform: [{ translateX: from * (light.value * 620 - 260) }, { rotate: '14deg' }],
  }));

  return (
    <View style={styles.fill}>
      <Animated.View style={[styles.fill, page]}>{children}</Animated.View>
      {!still && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
          <Animated.View style={[styles.sheen, sheen]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  sheen: { position: 'absolute', top: -120, bottom: -120, left: '25%', width: 190, experimental_backgroundImage: SHEEN, ...({ backgroundImage: SHEEN } as object) },
});
