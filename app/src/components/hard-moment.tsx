import { useEffect, useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { clock } from '../audio/voice-types';
import { glass } from '../theme';
import { Backdrop } from './backdrop';
import { PaletteContext, Surface, surfaceStyle } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

const LENGTH = 10 * 60;
/** One breath: what to do, for how many seconds, and how big the circle ends up. */
const BREATH = [
  { name: 'تنفس لداخل', seconds: 4, size: 1 },
  { name: 'احبس', seconds: 4, size: 1 },
  { name: 'طلع النفس بالعقل', seconds: 6, size: 0.62 },
];
const CYCLE = BREATH.reduce((sum, b) => sum + b.seconds, 0);

function breathAt(second: number) {
  let left = second % CYCLE;
  for (let i = 0; i < BREATH.length; i++) {
    if (left < BREATH[i].seconds) return i;
    left -= BREATH[i].seconds;
  }
  return 0;
}

type Props = { words: string; wins: number; onWin: () => void; onClose: () => void };

/** Ten minutes of breathing to let an urge pass. */
export function HardMoment({ words, wins, onWin, onClose }: Props) {
  const p = glass;
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const [startedAt] = useState(Date.now);
  const [now, setNow] = useState(startedAt);
  const won = useRef(false);

  const passed = Math.max(0, (now - startedAt) / 1000);
  const over = passed >= LENGTH;
  const step = breathAt(passed);

  useEffect(() => {
    if (over) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [over]);

  useEffect(() => {
    if (!over || won.current) return;
    won.current = true;
    onWin();
  }, [over, onWin]);

  const scale = useSharedValue(0.62);
  useEffect(() => {
    if (still) return;
    scale.value = withTiming(over ? 1 : BREATH[step].size, { duration: BREATH[step].seconds * 1000, easing: Easing.inOut(Easing.sin) });
  }, [step, over, still, scale]);
  const breathing = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Modal animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <PaletteContext.Provider value={p}>
        <Backdrop />
        <ScrollView
          contentContainerStyle={[styles.page, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 28 }]}>
          <Txt size={20} style={{ textAlign: 'center', lineHeight: 34 }}>
            {words}
          </Txt>
          <View style={styles.circle}>
            <Animated.View style={[StyleSheet.absoluteFill, breathing]}>
              <Surface kind="raised" hue={over ? 'teal' : 'violet'} radius={130} style={{ flex: 1 }} />
            </Animated.View>
            <Txt size={over ? 24 : 18} weight="medium" tint={p.ink} style={{ textAlign: 'center' }} accessibilityLiveRegion="polite">
              {over ? 'غلبتها!' : BREATH[step].name}
            </Txt>
          </View>
          <View style={{ alignItems: 'center', gap: 6 }}>
            {!over && (
              <Txt size={38} weight="light" style={{ lineHeight: 50 }}>
                {clock(Math.ceil(LENGTH - passed))}
              </Txt>
            )}
            <Txt tint={p.soft} style={{ textAlign: 'center' }}>
              {over ? `هذي ${wins <= 1 ? 'أول مرة' : `المرة ${wins}`} تغلبها. افتخر بروحك.` : 'ابقى معايا حتى يكمل الوقت. نوض، تمشى، اشرب الما.'}
            </Txt>
          </View>
          <Tap haptic style={[surfaceStyle(p, 'raisedSmall', 27), styles.button]} onPress={onClose}>
            <Txt size={17} weight="medium" tint={over ? p.accent : p.soft}>
              {over ? 'نكمل طريقي' : 'خرج، راني مليح'}
            </Txt>
          </Tap>
        </ScrollView>
      </PaletteContext.Provider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, alignItems: 'center', justifyContent: 'space-between', gap: 28, paddingHorizontal: 32 },
  circle: { width: 260, height: 260, alignItems: 'center', justifyContent: 'center' },
  button: { height: 54, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
});
