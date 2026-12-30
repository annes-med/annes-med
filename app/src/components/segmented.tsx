import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { SPRING } from './motion';
import { hueStyle, onBar, onHue, Surface, usePalette, type Kind } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

type Option<T> = { id: T; name: string; label?: string; icon?: (tint: string) => ReactNode };
type Props<T> = { options: Option<T>[]; value: T; onChange: (v: T) => void; height?: number; size?: number; role?: 'radio' | 'tab'; kind?: Kind; /** Icons above the names, for many options. */ stacked?: boolean };

const PAD = 4;

/** Options pressed into the surface, with one raised key that slides to the chosen one. */
export function Segmented<T extends string | number>({ options, value, onChange, height = 46, size = 15, role = 'radio', kind = 'well', stacked }: Props<T>) {
  const page = usePalette();
  const p = kind === 'bar' ? onBar(page) : page;
  const key = onHue(page, 'key');
  const [width, setWidth] = useState(0);
  const found = options.findIndex((o) => o.id === value);
  const index = Math.max(0, found);
  const cell = (width - PAD * 2) / options.length;
  const at = useSharedValue(index);

  useEffect(() => {
    at.value = withSpring(index, SPRING);
  }, [at, index]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: -at.value * cell }] }));

  return (
    <Surface
      kind={kind}
      radius={height / 2}
      style={{ height, padding: PAD, flexDirection: 'row' }}
      accessibilityRole={role === 'tab' ? 'tablist' : 'radiogroup'}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && found >= 0 && (
        <Animated.View
          pointerEvents="none"
          style={[hueStyle(p, 'key', (height - PAD * 2) / 2), styles.key, { width: cell, height: height - PAD * 2 }, slide]}
        />
      )}
      {options.map((o) => {
        const on = o.id === value;
        const tint = on ? key.ink : p.soft;
        return (
          <Tap
            key={o.id}
            haptic
            accessibilityRole={role}
            accessibilityLabel={o.label ?? o.name}
            {...(role === 'tab' ? { 'aria-selected': on } : { 'aria-checked': on })}
            hitSlop={{ top: 6, bottom: 6 }}
            style={[styles.option, stacked && { flexDirection: 'column', gap: 1 }]}
            onPress={() => onChange(o.id)}>
            {o.icon && <View>{o.icon(tint)}</View>}
            <Txt size={size} weight={on ? 'medium' : 'regular'} tint={tint} numberOfLines={1} maxFontSizeMultiplier={stacked ? 1.1 : 1.3}>
              {o.name}
            </Txt>
          </Tap>
        );
      })}
    </Surface>
  );
}

const styles = StyleSheet.create({
  key: { position: 'absolute', top: PAD, right: PAD },
  option: { flex: 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
});
