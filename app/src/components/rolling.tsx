import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import type { font } from '../theme';
import { Txt } from './txt';

type Look = { size: number; line: number; weight?: keyof typeof font; tint?: string };
type Props = Look & { /** Digits and signs only; letters would lose their joins. */ text: string; label?: string; /** Starts by rolling up from zero. */ intro?: boolean };

const value = (text: string) => Number(text.replace(/\D/g, ''));

/** A number whose digits roll like a counter: up when it grows, down when it shrinks. */
export function Rolling({ text, label, intro, ...look }: Props) {
  const still = useReducedMotion();
  const [seen, setSeen] = useState({ text, before: intro ? text.replace(/\d/g, '0') : text, turn: 0 });
  // Kept in step while drawing, so the old digits are never shown again
  if (seen.text !== text) setSeen({ text, before: seen.text, turn: seen.turn + 1 });
  const { before, turn } = seen;
  const up = value(text) >= value(before);
  const old = before.padStart(text.length, ' ').slice(-text.length);
  return (
    <View style={styles.row} accessible accessibilityRole="text" accessibilityLabel={label ?? text}>
      {[...text].map((now, i) => {
        // Counted from the right, so the units stay the units when a digit is added
        const place = text.length - i;
        const moves = !still && now !== old[i];
        return <Digit key={moves ? `${place}-${turn}` : `${place}`} now={now} was={moves ? old[i] : null} up={up} delay={place} {...look} />;
      })}
    </View>
  );
}

function Digit({ now, was, up, delay, size, line, weight, tint }: Look & { now: string; was: string | null; up: boolean; delay: number }) {
  const t = useSharedValue(was === null ? 1 : 0);
  useEffect(() => {
    // The larger places are heavier and land last
    t.value = withSpring(1, { duration: 420 + delay * 70, dampingRatio: 0.72 });
  }, [t, delay]);
  const way = up ? 1 : -1;
  const coming = useAnimatedStyle(() => ({ opacity: Math.min(1, t.value * 1.2), transform: [{ translateY: (1 - t.value) * line * 0.8 * way }] }));
  const going = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - t.value * 1.3), transform: [{ translateY: -t.value * line * 0.8 * way }] }));
  const text = { size, weight, tint, maxFontSizeMultiplier: 1, style: [styles.digit, { lineHeight: line }] };
  return (
    <View style={{ height: line, overflow: 'hidden' }} aria-hidden>
      <Animated.View style={coming}>
        <Txt {...text}>{now}</Txt>
      </Animated.View>
      {was !== null && (
        <Animated.View style={[StyleSheet.absoluteFill, going]}>
          <Txt {...text}>{was}</Txt>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', direction: 'ltr' },
  digit: { textAlign: 'center', fontVariant: ['tabular-nums'] },
});
