import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { Check } from './icons';
import { hueStyle, surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';

const HEIGHT = 62;
const SHOWN = 640;

/** A wide key that closes into a circle with a check mark when pressed, then does its work. */
export function MorphButton({ label, disabled, onPress, children }: { label: string; disabled?: boolean; onPress: () => void; children: ReactNode }) {
  const p = usePalette();
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [busy, setBusy] = useState(false);
  const shut = useSharedValue(0);
  const tick = useSharedValue(0);

  const key = useAnimatedStyle(() => ({ width: width - (width - HEIGHT) * shut.value }));
  const words = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - shut.value * 2.2) }));
  const mark = useAnimatedStyle(() => ({ opacity: Math.min(1, tick.value * 2), transform: [{ scale: 0.4 + tick.value * 0.6 }, { rotate: `${(1 - tick.value) * -50}deg` }] }));

  const press = () => {
    if (busy) return;
    if (still || !width) return onPress();
    setBusy(true);
    shut.value = withTiming(1, { duration: 260, easing: Easing.bezier(0.77, 0, 0.175, 1) });
    tick.value = withDelay(200, withSpring(1, { duration: 380, dampingRatio: 0.55 }));
    setTimeout(() => {
      onPress();
      setBusy(false);
      shut.value = withDelay(200, withTiming(0, { duration: 1 }));
      tick.value = withDelay(200, withTiming(0, { duration: 1 }));
    }, SHOWN);
  };

  return (
    <Tap haptic disabled={disabled} accessibilityLabel={label} style={styles.hit} onPress={press} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={[disabled ? surfaceStyle(p, 'well', HEIGHT / 2) : hueStyle(p, 'key', HEIGHT / 2), styles.key, width > 0 ? key : { width: '100%' }]}>
        <Animated.View style={[styles.words, words]}>{children}</Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, styles.mark, mark]}>
          <View>
            <Check size={28} color={p.hues.key.ink} strokeWidth={3} />
          </View>
        </Animated.View>
      </Animated.View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  hit: { height: HEIGHT, alignItems: 'center' },
  key: { height: HEIGHT, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  words: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { alignItems: 'center', justifyContent: 'center' },
});
