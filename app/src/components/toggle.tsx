import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import type { Bell } from './icons';
import { Surface, surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

type ToggleProps = { /** Read aloud instead of the text. */ label?: string; text: string; icon: typeof Bell; on: boolean; onChange: (on: boolean) => void };

const TRAVEL = 28;

/** A line of text with a switch at its end. */
export function Toggle({ text, label = text, icon: Icon, on, onChange }: ToggleProps) {
  const p = usePalette();
  const at = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    at.value = withSpring(on ? 1 : 0, { duration: 420, dampingRatio: 0.7 });
  }, [at, on]);
  const lit = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, at.value)) }));
  // Stretches on its way across, like a drop
  const slide = useAnimatedStyle(() => {
    const half = Math.sin(Math.PI * Math.max(0, Math.min(1, at.value)));
    return { transform: [{ translateX: -at.value * TRAVEL }, { scaleX: 1 + half * 0.4 }, { scaleY: 1 - half * 0.16 }] };
  });
  return (
    <Tap haptic accessibilityRole="switch" accessibilityLabel={label} aria-checked={on} style={styles.line} onPress={() => onChange(!on)}>
      <Icon size={20} color={on ? p.accent : p.soft} />
      <Txt style={{ flex: 1 }}>{text}</Txt>
      <Surface kind="well" radius={17} style={styles.track}>
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 17, backgroundColor: p.fill }, lit]} />
        <Animated.View style={[surfaceStyle(p, 'raisedSmall', 13), styles.knob, slide]}>
          <View style={[styles.lamp, { backgroundColor: on ? p.accent : p.faint }]} />
        </Animated.View>
      </Surface>
    </Tap>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  track: { width: 62, height: 34, padding: 4, flexDirection: 'row' },
  knob: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  lamp: { width: 8, height: 8, borderRadius: 4 },
});
