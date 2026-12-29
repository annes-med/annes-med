import { StyleSheet, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';

import type { Bell } from './icons';
import { Surface, surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

type ToggleProps = { label: string; text: string; icon: typeof Bell; on: boolean; onChange: (on: boolean) => void };

/** A line of text with a switch at its end. */
export function Toggle({ label, text, icon: Icon, on, onChange }: ToggleProps) {
  const p = usePalette();
  return (
    <Tap haptic accessibilityRole="switch" accessibilityLabel={label} aria-checked={on} style={styles.line} onPress={() => onChange(!on)}>
      <Icon size={20} color={on ? p.accent : p.soft} />
      <Txt style={{ flex: 1 }}>{text}</Txt>
      <Surface kind="well" radius={17} style={[styles.track, on && { justifyContent: 'flex-end' }]}>
        <Animated.View layout={LinearTransition.duration(180)} style={[surfaceStyle(p, 'raisedSmall', 13), styles.knob]}>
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
