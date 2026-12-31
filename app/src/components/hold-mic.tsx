import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import type { Hold } from '../audio/use-hold';
import { clock } from '../audio/voice-types';
import { isWeb } from '../theme';
import { Mic } from './icons';
import { hueStyle, surfaceStyle, usePalette } from './surface';
import { Txt } from './txt';

/** Let go this far from the button and nothing is kept. */
const AWAY = 110;

/** Records for as long as it is pressed. */
export function HoldMic({ hold, label, size }: { hold: Hold; label: string; size: number }) {
  const p = usePalette();
  const from = useRef({ x: 0, y: 0, away: false });
  const [down, setDown] = useState(false);
  const grown = useSharedValue(0);
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: 1 + grown.value * 0.28 }] }));
  const press = (on: boolean) => {
    setDown(on);
    grown.value = withSpring(on ? 1 : 0, { duration: 320, dampingRatio: 0.6 });
  };
  const lift = () => {
    press(false);
    hold.end(!from.current.away);
  };

  return (
    <Animated.View
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="اضغط وخليك ضاغط وانت تهدر"
      // A screen reader cannot hold: one tap starts, the next one ends
      onAccessibilityTap={() => (hold.startedAt === null ? hold.begin() : hold.end())}
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        from.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, away: false };
        press(true);
        if (!isWeb) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        hold.begin();
        return true; // keeps the page from scrolling away with the finger
      }}
      onResponderMove={(e) => {
        const { x, y } = from.current;
        from.current.away = Math.hypot(e.nativeEvent.pageX - x, e.nativeEvent.pageY - y) > AWAY;
      }}
      onResponderRelease={lift}
      onResponderTerminate={lift}
      {...(isWeb ? { onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault() } : null)}
      style={[
        down ? hueStyle(p, 'key', size / 2) : surfaceStyle(p, 'raisedSmall', size / 2),
        { width: size, height: size, alignItems: 'center', justifyContent: 'center' },
        isWeb && ({ touchAction: 'none', userSelect: 'none', WebkitTouchCallout: 'none', cursor: 'pointer' } as object),
        grow,
      ]}>
      <View pointerEvents="none">
        <Mic size={size * 0.41} color={down ? p.hues.key.ink : p.ink} />
      </View>
    </Animated.View>
  );
}

const BARS = 26;

/** The words as they are heard; moving bars until the first one. */
export function LiveVoice({ hold }: { hold: Hold }) {
  const p = usePalette();
  const { level, words } = hold;
  const [bars, setBars] = useState<number[]>(() => Array(BARS).fill(0));
  useEffect(() => {
    const timer = setInterval(() => setBars((old) => [...old.slice(1), level()]), 90);
    return () => clearInterval(timer);
  }, [level]);
  return (
    <>
      {words ? (
        <Txt size={15} tint={p.ink} numberOfLines={2} style={{ flex: 1 }}>
          {words.split(' ').slice(-10).join(' ')}
        </Txt>
      ) : (
        <View style={{ flex: 1, height: 36, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' }} accessibilityLabel="راني نسمع">
          {bars.map((v, i) => (
            <View key={i} style={{ width: 3, borderRadius: 2, height: 4 + v * 30, backgroundColor: v > 0.05 ? p.accent : p.faint }} />
          ))}
        </View>
      )}
      <Txt weight="medium" tint={p.ink} style={{ minWidth: 46, textAlign: 'center' }}>
        {clock(Math.max(0, Date.now() - (hold.startedAt ?? Date.now())) / 1000)}
      </Txt>
    </>
  );
}
