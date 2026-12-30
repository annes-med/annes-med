import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { DAY_LETTERS, dayNumber, fullDate, monthGrid } from '../store/dates';
import { SPRING } from './motion';
import { hueStyle, onHue, Surface, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

const ROW = 46;
const PAD = 8;
const HEAD = 30;
const KEY = 42;

type Props = { selected: string; today: string; month: boolean; marks: Record<string, number>; onSelect: (day: string) => void };

/** Days pressed into the surface; a raised key slides to the chosen one. Opens from one week to the month. */
export function Calendar({ selected, today, month, marks, onSelect }: Props) {
  const p = usePalette();
  const [width, setWidth] = useState(0);
  const weeks = monthGrid(selected);
  const row = weeks.findIndex((w) => w.includes(selected));
  const col = weeks[row].indexOf(selected);
  const cell = (width - PAD * 2) / 7;

  const x = useSharedValue(col);
  const y = useSharedValue(row);
  const top = useSharedValue(month ? 0 : row); // first visible week
  const rows = useSharedValue(month ? weeks.length : 1);
  useEffect(() => {
    x.value = withSpring(col, SPRING);
    y.value = withSpring(row, SPRING);
    top.value = withSpring(month ? 0 : row, SPRING);
    rows.value = withSpring(month ? weeks.length : 1, SPRING);
  }, [x, y, top, rows, col, row, month, weeks.length]);

  const window = useAnimatedStyle(() => ({ height: rows.value * ROW + 6 }));
  const roll = useAnimatedStyle(() => ({ transform: [{ translateY: -top.value * ROW }] }));
  const key = useAnimatedStyle(() => ({
    transform: [{ translateX: -(x.value * cell + (cell - KEY) / 2) }, { translateY: y.value * ROW + (ROW - KEY) / 2 }],
  }));

  return (
    <Surface kind="well" radius={24} style={styles.well} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={styles.week} aria-hidden>
        {DAY_LETTERS.map((name, i) => (
          <Txt key={name} size={12} tint={i > 4 ? p.accent : p.soft} style={styles.letter}>
            {name}
          </Txt>
        ))}
      </View>
      <Animated.View style={[styles.window, window]}>
        <Animated.View style={roll}>
          {width > 0 && <Animated.View pointerEvents="none" style={[hueStyle(p, 'key', 21), styles.key, key]} />}
          {weeks.map((days, w) => {
            const hidden = !month && w !== row;
            return (
              <View key={days[0]} style={[styles.week, { height: ROW }]} aria-hidden={hidden} importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}>
                {days.map((d) => {
                  const on = d === selected;
                  const outside = month && d.slice(0, 7) !== selected.slice(0, 7);
                  return (
                    <Tap
                      key={d}
                      haptic
                      disabled={hidden}
                      tabIndex={hidden ? -1 : 0}
                      accessibilityLabel={fullDate(d) + (d === today ? '، اليوم' : '')}
                      aria-selected={on}
                      style={styles.day}
                      onPress={() => onSelect(d)}>
                      <Txt
                        size={16}
                        weight={on || d === today ? 'bold' : 'regular'}
                        tint={on ? p.hues.key.ink : outside ? p.faint : p.ink}
                        style={[{ lineHeight: 22 }, d === today && !on && styles.today]}>
                        {dayNumber(d)}
                      </Txt>
                      <View style={styles.dots}>
                        {Array.from({ length: Math.min(3, marks[d] ?? 0) }, (_, i) => (
                          <View key={i} style={[styles.dot, { backgroundColor: on ? onHue(p, 'key').accent : p.accent }]} />
                        ))}
                      </View>
                    </Tap>
                  );
                })}
              </View>
            );
          })}
        </Animated.View>
      </Animated.View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  well: { paddingHorizontal: PAD, paddingBottom: 4 },
  week: { flexDirection: 'row' },
  letter: { flex: 1, textAlign: 'center', height: HEAD, lineHeight: HEAD + 4 },
  window: { overflow: 'hidden' },
  key: { position: 'absolute', top: 0, right: 0, width: KEY, height: KEY },
  day: { flex: 1, height: ROW, alignItems: 'center', justifyContent: 'center' },
  today: { textDecorationLine: 'underline' },
  dots: { flexDirection: 'row', gap: 3, height: 4 },
  dot: { width: 4, height: 4, borderRadius: 2 },
});
