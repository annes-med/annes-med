import { useRef } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type HostInstance } from 'react-native';

import { isWeb } from '../theme';
import { usePalette } from './surface';
import { waveAt } from './wave';

type Props = { value: number; onChange: (v: number) => void; label: string };

const KNOB = 26;
const BARS = 27;
const clamp = (v: number) => Math.min(1, Math.max(0.05, v));

/** Volume slider that fills from the right. */
export function Slider({ value, onChange, label }: Props) {
  const p = usePalette();
  const ref = useRef<HostInstance>(null);
  const box = useRef({ x: 0, w: 1 });

  const move = (e: GestureResponderEvent) => 
    onChange(clamp(1 - (e.nativeEvent.pageX - box.current.x - KNOB / 2) / (box.current.w - KNOB)));
  const step = (d: number) => onChange(clamp(value + d));

  const webKeys = isWeb
    ? {
        tabIndex: 0 as const,
        onKeyDown: (e: { key: string; preventDefault: () => void }) => {
          const d = { ArrowLeft: 0.05, ArrowUp: 0.05, ArrowRight: -0.05, ArrowDown: -0.05 }[e.key];
          if (d) {
            e.preventDefault();
            step(d);
          }
        },
      }
    : {};

  return (
    <View
      ref={ref}
      style={[styles.hit, isWeb && ({ touchAction: 'pan-y', cursor: 'pointer' } as object)]}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 0.1 : -0.1)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        e.persist?.();
        ref.current?.measureInWindow((x, _y, w) => {
          box.current = { x, w: w || 1 };
          move(e);
        });
      }}
      onResponderMove={move}
      {...(webKeys as object)}>
      <View style={styles.track} pointerEvents="none">
        {Array.from({ length: BARS }, (_, i) => {
          const at = i / (BARS - 1);
          // The bars rise around the knob
          const near = Math.max(0, 1 - Math.abs(at - value) * 7);
          return <View key={i} style={{ width: 3, borderRadius: 2, height: 7 + waveAt(i) * 13 + near * 13, backgroundColor: at <= value ? p.fill : p.faint }} />;
        })}
      </View>
      <View style={styles.rail} pointerEvents="none">
        <View style={{ width: `${value * 100}%` }} />
        <View style={[styles.knob, { backgroundColor: p.ink, boxShadow: '0px 3px 10px rgba(0,0,0,0.3)' }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hit: { flex: 1, height: 48, justifyContent: 'center' },
  track: { height: 34, paddingHorizontal: KNOB / 2 - 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rail: { position: 'absolute', left: KNOB, right: 0, flexDirection: 'row' },
  knob: { width: 14, height: 40, borderRadius: 7, marginHorizontal: (KNOB - 14) / 2, flexShrink: 0 },
});
