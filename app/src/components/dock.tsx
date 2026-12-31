import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';

import { Icon3D, type Icon3DName } from './icon3d';
import { SPRING } from './motion';
import { glassStyle, hueStyle, onBar, onHue, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

type Place<T> = { id: T; name: string; icon: Icon3DName };

const PAD = 5;
const ICON = 25;
const SHINE = 'linear-gradient(180deg, rgba(255,255,255,0.42), rgba(255,255,255,0))';

/** The bar between the pages: a pane of glass, a coloured glass key that tips over as it slides, and icons that stand up out of it. */
export function Dock<T extends string>({ places, value, onChange, height }: { places: Place<T>[]; value: T; onChange: (v: T) => void; height: number }) {
  const page = usePalette();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, places.findIndex((o) => o.id === value));
  const cell = (width - PAD * 2) / places.length;
  const at = useSharedValue(index);
  const to = useSharedValue(index);

  useEffect(() => {
    to.value = index;
    at.value = withSpring(index, SPRING);
  }, [at, to, index]);
  const slide = useAnimatedStyle(() => {
    const left = Math.max(-1, Math.min(1, to.value - at.value));
    return { transform: [{ translateX: -at.value * cell }, { perspective: 320 }, { rotateY: `${left * 62}deg` }, { scale: 1 - Math.abs(left) * 0.08 }] };
  });

  return (
    <View style={[glassStyle(page, height / 2), { height, padding: PAD, flexDirection: 'row' }]} accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Animated.View pointerEvents="none" style={[hueStyle(page, 'key', (height - PAD * 2) / 2), styles.key, { width: cell, height: height - PAD * 2 }, slide]}>
          <View style={styles.shine} />
        </Animated.View>
      )}
      {places.map((o, i) => {
        const on = o.id === value;
        return (
          <Tap key={o.id} haptic accessibilityRole="tab" aria-selected={on} accessibilityLabel={o.name} hitSlop={{ top: 12, bottom: 6 }} style={styles.place} onPress={() => onChange(o.id)}>
            <Standing at={at} index={i}>
              <Icon3D name={o.icon} size={ICON} dim={!on} />
            </Standing>
            <Txt size={11.5} weight={on ? 'medium' : 'regular'} tint={on ? onHue(page, 'key').ink : onBar(page).soft} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {o.name}
            </Txt>
          </Tap>
        );
      })}
    </View>
  );
}

/** Rises and turns to face you as the key arrives under it. */
function Standing({ at, index, children }: { at: SharedValue<number>; index: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const away = at.value - index;
    const near = Math.max(0, 1 - Math.abs(away));
    return {
      transform: [{ perspective: 240 }, { translateY: -11 * near }, { scale: 1 + 0.5 * near }, { rotateY: `${interpolate(away, [-1, -0.5, 0, 0.5, 1], [0, -55, 0, 55, 0], 'clamp')}deg` }],
    };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  key: { position: 'absolute', top: PAD, right: PAD, overflow: 'hidden' },
  shine: { position: 'absolute', top: 2, left: 10, right: 10, height: '42%', borderRadius: 20, experimental_backgroundImage: SHINE, ...({ backgroundImage: SHINE } as object) },
  place: { flex: 1, gap: 1, alignItems: 'center', justifyContent: 'center' },
});
