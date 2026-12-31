import { useEffect } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { Backdrop } from '../components/backdrop';
import { Fingerprint } from '../components/icons';
import { glassStyle, usePalette } from '../components/surface';
import { Tap } from '../components/tap';
import { Txt } from '../components/txt';
import { dayName, dayNumber, monthName, todayKey } from '../store/dates';
import type { LockApi } from '../store/use-lock';
import { isWeb } from '../theme';

const PAD = 124;

/** What is seen until the finger is read. It asks by itself; the pad asks again. */
export function Lock({ api }: { api: LockApi }) {
  const p = usePalette();
  const { open } = api;
  const day = todayKey();
  useEffect(() => {
    if (isWeb) return;
    // Android drops a prompt that comes before the screen has settled
    const timer = setTimeout(open, 250);
    return () => clearTimeout(timer);
  }, [open]);

  return (
    <Modal visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => {}}>
      <View style={[styles.page, { backgroundColor: p.ground }]}>
        <Backdrop />
        <Animated.View entering={FadeIn.duration(260)} style={styles.middle}>
          <View style={{ alignItems: 'center' }}>
            <Txt size={96} weight="bold" tint={p.accent} maxFontSizeMultiplier={1} style={{ lineHeight: 112 }}>
              {dayNumber(day)}
            </Txt>
            <Txt size={22} weight="medium">
              {dayName(day)}
            </Txt>
            <Txt tint={p.soft}>{monthName(day)}</Txt>
          </View>
          <View style={{ alignItems: 'center', gap: 22 }}>
            <View>
              <Ring delay={0} />
              <Ring delay={1100} />
              <Tap haptic accessibilityLabel="افتح بالبصمة" style={[glassStyle(p, PAD / 2), styles.pad]} onPress={open}>
                <Fingerprint size={62} color={p.accent} strokeWidth={1.7} />
              </Tap>
            </View>
            <Txt tint={p.soft}>حط صبعك باش يتحل</Txt>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** A quiet ripple that spreads from the pad. */
function Ring({ delay }: { delay: number }) {
  const p = usePalette();
  const still = useReducedMotion();
  const v = useSharedValue(0);
  useEffect(() => {
    if (!still) v.value = withDelay(delay, withRepeat(withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }), -1));
  }, [v, delay, still]);
  const style = useAnimatedStyle(() => ({ opacity: v.value === 0 ? 0 : 0.4 * (1 - v.value), transform: [{ scale: 1 + v.value * 0.55 }] }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: PAD / 2, borderWidth: 2, borderColor: p.accent }, style]} />;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'space-evenly', paddingVertical: 60 },
  // The browser frames whatever a new window opens on
  pad: { width: PAD, height: PAD, alignItems: 'center', justifyContent: 'center', ...({ outlineStyle: 'none' } as object) },
});
