import { useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';

import { isWeb } from '../theme';

const SIZE = 92;
const ZOOM = 1.45;
const RIM =
  'inset 0px 0px 0px 1.5px rgba(255,255,255,0.55), inset 0px 6px 12px rgba(255,255,255,0.35), inset 0px -8px 14px rgba(255,255,255,0.18), inset 7px 0px 12px rgba(255,255,255,0.12), 0px 10px 22px rgba(0,0,0,0.35)';
const SHINE = 'linear-gradient(200deg, rgba(255,255,255,0.75), rgba(255,255,255,0))';

/** A drop of clear glass floating over a picture. It enlarges what is under it (`children`, drawn again) and follows the finger. */
export function Lens({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const still = useReducedMotion();
  const x = useSharedValue(width * 0.3);
  const y = useSharedValue(height * 0.45);
  const held = useSharedValue(0);
  const drift = useSharedValue(0);
  const start = useRef({ x: 0, y: 0, px: 0, py: 0 });

  useEffect(() => {
    if (!still) drift.value = withRepeat(withTiming(1, { duration: 11_000, easing: Easing.linear }), -1);
  }, [drift, still]);

  // Lags a little behind the finger and stretches along the way, like water
  const sx = useSharedValue(1);
  const sy = useSharedValue(1);
  const clampX = (v: number) => Math.max(SIZE * 0.42, Math.min(width - SIZE * 0.42, v));
  const clampY = (v: number) => Math.max(SIZE * 0.42, Math.min(height - SIZE * 0.42, v));
  const last = useRef({ px: 0, py: 0 });
  const move = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    x.value = withSpring(clampX(start.current.x + pageX - start.current.px), { damping: 16, stiffness: 240, mass: 0.6 });
    y.value = withSpring(clampY(start.current.y + pageY - start.current.py), { damping: 16, stiffness: 240, mass: 0.6 });
    const pull = (Math.min(22, Math.abs(pageX - last.current.px)) - Math.min(22, Math.abs(pageY - last.current.py))) / 80;
    last.current = { px: pageX, py: pageY };
    sx.value = withSpring(1 + pull, { damping: 9, stiffness: 190, mass: 0.5 });
    sy.value = withSpring(1 - pull, { damping: 9, stiffness: 190, mass: 0.5 });
  };
  const drop = () => {
    held.value = withSpring(0, { duration: 500, dampingRatio: 0.6 });
    sx.value = withSpring(1, { damping: 7, stiffness: 170, mass: 0.6 });
    sy.value = withSpring(1, { damping: 7, stiffness: 170, mass: 0.6 });
  };

  const place = useAnimatedStyle(() => {
    const a = drift.value * Math.PI * 2;
    return {
      transform: [
        { translateX: x.value + Math.sin(a) * 16 - SIZE / 2 },
        { translateY: y.value + Math.sin(a * 2) * 6 - SIZE / 2 },
        { scaleX: sx.value * (1 + held.value * 0.12) },
        { scaleY: sy.value * (1 + held.value * 0.12) },
      ],
    };
  });
  const picture = useAnimatedStyle(() => {
    const a = drift.value * Math.PI * 2;
    const cx = x.value + Math.sin(a) * 16;
    const cy = y.value + Math.sin(a * 2) * 6;
    return {
      transform: [{ translateX: SIZE / 2 - width / 2 - ZOOM * (cx - width / 2) }, { translateY: SIZE / 2 - height / 2 - ZOOM * (cy - height / 2) }, { scale: ZOOM }],
    };
  });

  return (
    <Animated.View
      aria-hidden
      style={[styles.lens, isWeb && ({ touchAction: 'none', cursor: 'grab' } as object), place]}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        const { pageX, pageY } = e.nativeEvent;
        start.current = { x: x.value, y: y.value, px: pageX, py: pageY };
        last.current = { px: pageX, py: pageY };
        held.value = withSpring(1, { duration: 350, dampingRatio: 0.6 });
      }}
      onResponderMove={move}
      onResponderRelease={drop}
      onResponderTerminate={drop}>
      <View pointerEvents="none" style={styles.glass}>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width, height }, picture]}>{children}</Animated.View>
        <View style={styles.shine} />
      </View>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: SIZE / 2, boxShadow: RIM }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  lens: { position: 'absolute', left: 0, top: 0, width: SIZE, height: SIZE },
  glass: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, overflow: 'hidden', direction: 'ltr' },
  shine: { position: 'absolute', top: 9, left: 20, width: 34, height: 15, borderRadius: 12, transform: [{ rotate: '-24deg' }], experimental_backgroundImage: SHINE, ...({ backgroundImage: SHINE } as object) },
});
