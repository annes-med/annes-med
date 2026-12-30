import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { Mix } from '../audio/sounds';
import { usePalette } from './surface';


/** Repeating 0→1 value. `back` returns smoothly instead of jumping to 0. */
function useLoop(ms: number, on: boolean, back = false) {
  const v = useSharedValue(0);
  const still = useReducedMotion();
  useEffect(() => {
    v.value = 0;
    if (on && !still) {
      v.value = withRepeat(withTiming(1, { duration: ms, easing: back ? Easing.inOut(Easing.sin) : Easing.linear }), -1, back);
    }
  }, [v, ms, on, back, still]);
  return v;
}

const Art = ({ children }: { children: ReactNode }) => (
  <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 400 340" preserveAspectRatio="xMidYMax slice">
    {children}
  </Svg>
);

/** Full-size layer that fades in while its sound is in the mix. */
function Layer({ on, children }: { on: boolean; children: ReactNode }) {
  const o = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    o.value = withTiming(on ? 1 : 0, { duration: 700 });
  }, [o, on]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      {children}
    </Animated.View>
  );
}

function Shift({ v, x = 0, y = 0, fade, children }: { v: SharedValue<number>; x?: number; y?: number; fade?: boolean; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({
    opacity: fade ? Math.sin(v.value * Math.PI) : 1,
    transform: [{ translateX: x * v.value }, { translateY: y * v.value }],
  }));
  // Wider than the picture, so sliding never shows an edge
  const wide = { left: -Math.abs(x), right: -Math.abs(x) };
  return <Animated.View style={[StyleSheet.absoluteFill, wide, style]}>{children}</Animated.View>;
}

// Fixed scatter, so the picture is the same on every render
const scatter = (n: number, seed: number) =>
  Array.from({ length: n }, (_, i) => {
    const r = (k: number) => (((Math.sin((i + 1) * 127.1 * k + seed) * 43758.5453) % 1) + 1) % 1;
    return [r(1), r(2.3), r(3.7)] as const;
  });
const STARS = scatter(46, 3);
const DROPS = scatter(46, 11);
const FLIES = scatter(14, 29);

function Rain({ on, height }: { on: boolean; height: number }) {
  const v = useLoop(750, on);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -height + v.value * height }] }));
  const sheet = (
    <Svg width="100%" height={height} viewBox="0 0 400 340" preserveAspectRatio="none">
      {DROPS.map(([x, y, s], i) => (
        <Rect key={i} x={x * 400} y={y * 316} width={1.6} height={10 + s * 14} rx={0.8} fill="#A9C6F5" opacity={0.3 + s * 0.45} />
      ))}
    </Svg>
  );
  return (
    <Layer on={on}>
      <Animated.View style={style}>
        {sheet}
        {sheet}
      </Animated.View>
    </Layer>
  );
}

function Lightning({ on }: { on: boolean }) {
  const v = useSharedValue(0);
  const still = useReducedMotion();
  useEffect(() => {
    v.value = 0;
    if (on && !still) {
      // One soft glow every nine seconds, never a strobe
      v.value = withRepeat(withSequence(withDelay(7600, withTiming(1, { duration: 250 })), withTiming(0, { duration: 1150 })), -1);
    }
  }, [v, on, still]);
  const glow = useAnimatedStyle(() => ({ opacity: 0.3 * v.value }));
  return (
    <Layer on={on}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#C9D4FF' }, glow]} />
      <Art>
        <G fill="#3B465E">
          <Ellipse cx={90} cy={146} rx={74} ry={24} />
          <Ellipse cx={64} cy={134} rx={40} ry={26} />
          <Ellipse cx={112} cy={130} rx={46} ry={32} />
        </G>
      </Art>
    </Layer>
  );
}

function Windmill({ on, height }: { on: boolean; height: number }) {
  const v = useLoop(5200, on);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${v.value * 360}deg` }] }));
  return (
    <Layer on={on}>
      <View style={[styles.mill, { top: height - 172 }]}>
        <View style={styles.pole} />
        <Animated.View style={[styles.blades, spin]}>
          <Svg width={84} height={84} viewBox="-42 -42 84 84">
            {[0, 120, 240].map((a) => (
              <Path key={a} d="M0 0 C7 -12 5 -30 0 -41 C-3 -28 -3 -12 0 0Z" fill="#DCE4FF" transform={`rotate(${a})`} />
            ))}
            <Circle r={4} fill="#DCE4FF" />
          </Svg>
        </Animated.View>
      </View>
    </Layer>
  );
}

/** Night landscape that shows what is playing: rain falls, the fire burns, the sea moves. */
export function NightScene({ height, mix }: { height: number; mix: Mix }) {
  const { scene } = usePalette();
  const on = (id: keyof Mix) => id in mix;
  const wind = useLoop(5200, on('wind'));
  const swell = useLoop(4200, on('sea'), true);
  const flame = useLoop(430, on('fire'), true);
  const flies = useLoop(3400, on('crickets'), true);
  const water = useLoop(2600, on('river'));
  const fog = useLoop(9000, on('brown'), true);

  const flicker = useAnimatedStyle(() => ({ opacity: 0.7 + 0.3 * flame.value }));
  const blink = useAnimatedStyle(() => ({ opacity: 0.25 + 0.75 * flies.value }));
  const blinkBack = useAnimatedStyle(() => ({ opacity: 1 - 0.75 * flies.value }));

  return (
    <View style={[StyleSheet.absoluteFill, styles.sky, { backgroundColor: scene.sky }]} pointerEvents="none">
      <Art>
        {STARS.map(([x, y, s], i) => (
          <Circle key={i} cx={x * 400} cy={104 + y * 100} r={0.6 + s * 1.1} fill="#E9EDFF" opacity={0.35 + s * 0.6} />
        ))}
        <Circle cx={322} cy={146} r={24} fill="#F3E3BC" />
        <Circle cx={333} cy={138} r={21} fill={scene.sky} />
      </Art>
      <Lightning on={on('thunder')} />
      <Layer on={on('wind')}>
        <Shift v={wind} x={150} fade>
          <Art>
            <G stroke="#B9C6F2" strokeWidth={2.4} strokeLinecap="round" fill="none" opacity={0.75}>
              <Path d="M20 138 H120 C146 138 146 112 128 112 C116 112 114 124 122 127" />
              <Path d="M66 156 H196" />
              <Path d="M140 176 H226 C248 176 246 198 232 197" />
            </G>
          </Art>
        </Shift>
      </Layer>
      <Art>
        <Path d="M-40 236 C40 176 96 184 160 220 S290 172 440 226 V350 H-40Z" fill={scene.far} />
      </Art>
      <Layer on={on('sea')}>
        <Art>
          <Rect x={-60} y={234} width={520} height={120} fill="#2C4F7D" />
        </Art>
        <Shift v={swell} x={26} y={-5}>
          <Art>
            <Path d="M-60 246 q20 -11 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 V350 H-60Z" fill="#3A689F" />
          </Art>
        </Shift>
        <Shift v={swell} x={-30} y={4}>
          <Art>
            <Path d="M-60 264 q26 -12 52 0 t52 0 t52 0 t52 0 t52 0 t52 0 t52 0 t52 0 t52 0 t52 0 V350 H-60Z" fill="#24436B" />
          </Art>
        </Shift>
      </Layer>
      <Windmill on={on('fan')} height={height} />
      <Art>
        <Path d="M-40 276 C60 236 130 266 210 270 S350 238 440 262 V350 H-40Z" fill={scene.near} />
      </Art>
      <Layer on={on('river')}>
        <Art>
          <Path d="M236 268 C262 280 196 288 216 300 C240 314 168 318 176 350 H262 C258 322 292 312 268 298 C246 286 286 280 248 268Z" fill="#4B7FB5" />
        </Art>
        <Shift v={water} y={26} fade>
          <Art>
            <Path d="M236 280 h12 M214 296 h18 M234 306 h16 M206 316 h20" stroke="#CFE3FF" strokeWidth={2} strokeLinecap="round" />
          </Art>
        </Shift>
      </Layer>
      <Layer on={on('fire')}>
        <Animated.View style={[StyleSheet.absoluteFill, flicker]}>
          <Art>
            <Ellipse cx={98} cy={284} rx={70} ry={34} fill="#FF9A3C" opacity={0.16} />
            <Ellipse cx={98} cy={284} rx={42} ry={24} fill="#FF9A3C" opacity={0.22} />
            <Path d="M98 246 C112 262 118 272 114 283 C111 293 85 293 82 283 C79 273 92 266 98 246Z" fill="#FF8A2B" />
          </Art>
        </Animated.View>
        <Art>
          <Path d="M98 262 C106 272 108 278 105 285 C102 291 94 291 91 285 C89 278 95 273 98 262Z" fill="#FFD568" />
          <Path d="M78 292 L118 286 M78 286 L118 292" stroke="#5A3A33" strokeWidth={6} strokeLinecap="round" />
        </Art>
      </Layer>
      <Layer on={on('crickets')}>
        {[blink, blinkBack].map((style, half) => (
          <Animated.View key={half} style={[StyleSheet.absoluteFill, style]}>
            <Art>
              {FLIES.filter((_, i) => i % 2 === half).map(([x, y, s], i) => (
                <G key={i} fill="#E8FF8A">
                  <Circle cx={20 + x * 360} cy={218 + y * 84} r={5.5} opacity={0.2} />
                  <Circle cx={20 + x * 360} cy={218 + y * 84} r={1.6 + s} />
                </G>
              ))}
            </Art>
          </Animated.View>
        ))}
      </Layer>
      <Layer on={on('brown')}>
        <Shift v={fog} x={40}>
          <Art>
            <G fill="#8E9CD6" opacity={0.28}>
              <Rect x={-40} y={222} width={300} height={16} rx={8} />
              <Rect x={90} y={246} width={330} height={20} rx={10} />
              <Rect x={-60} y={274} width={280} height={16} rx={8} />
            </G>
          </Art>
        </Shift>
      </Layer>
      <Rain on={on('rain')} height={height} />
    </View>
  );
}

const styles = StyleSheet.create({
  sky: { overflow: 'hidden', direction: 'ltr' },
  mill: { position: 'absolute', left: 0, right: 0, alignItems: 'center', transform: [{ translateX: 34 }] },
  pole: { width: 4, height: 96, marginTop: 42, borderRadius: 2, backgroundColor: '#B9C5F0' },
  blades: { position: 'absolute', top: 0 },
});
