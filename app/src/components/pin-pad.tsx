import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { Erase } from './icons';
import { RoundButton } from './round-button';
import { Surface, usePalette } from './surface';
import { Txt } from './txt';

const LENGTH = 4;
const ROWS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['', '0', 'x']];

type Props = {
  title: string;
  /** Called with the four digits; answer false when they are wrong. */
  onDone: (pin: string) => boolean;
};

export function PinPad({ title, onDone }: Props) {
  const p = usePalette();
  const [pin, setPin] = useState('');
  const shake = useSharedValue(0);
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  useEffect(() => {
    if (pin.length < LENGTH) return;
    // Let the last dot fill before moving on
    const timer = setTimeout(() => {
      if (!onDone(pin)) shake.value = withSequence(...[-9, 9, -6, 6, 0].map((x) => withTiming(x, { duration: 55 })));
      setPin('');
    }, 140);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin]);

  const press = (key: string) => setPin((now) => (key === 'x' ? now.slice(0, -1) : now.length < LENGTH ? now + key : now));

  return (
    <View style={{ alignItems: 'center', gap: 26 }}>
      <Txt size={19} weight="medium" accessibilityLiveRegion="polite">
        {title}
      </Txt>
      <Animated.View style={[styles.dots, moved]} accessibilityLabel={`${pin.length} من ${LENGTH}`}>
        {Array.from({ length: LENGTH }, (_, i) => (
          <Surface key={i} kind="well" radius={11} style={styles.dot}>
            {i < pin.length && <View style={[styles.fill, { backgroundColor: p.accent }]} />}
          </Surface>
        ))}
      </Animated.View>
      <View style={{ gap: 18 }}>
        {ROWS.map((row) => (
          // Numbers read left to right, unlike the rest of the app
          <View key={row[0]} style={styles.row}>
            {row.map((key) =>
              key === '' ? (
                <View key="none" style={{ width: 72 }} />
              ) : (
                <RoundButton key={key} size={72} label={key === 'x' ? 'امسح رقم' : key} onPress={() => press(key)}>
                  {key === 'x' ? <Erase size={23} color={p.soft} /> : <Txt size={25}>{key}</Txt>}
                </RoundButton>
              ),
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', gap: 16 },
  dot: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  fill: { width: 12, height: 12, borderRadius: 6 },
  row: { flexDirection: 'row-reverse', gap: 26 },
});
