import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { usePalette } from './surface';

const Arc = Animated.createAnimatedComponent(Circle);
type Props = { size: number; stroke: number; /** 0 to 1. */ value: number; tint?: string; /** Small marks around the outside. */ ticks?: boolean; children?: ReactNode };

/** A dial that sweeps to its value, with a bead at the end of the arc. */
export function Dial({ size, stroke, value, tint, ticks, children }: Props) {
  const p = usePalette();
  const color = tint ?? p.fill;
  const still = useReducedMotion();
  const to = Math.max(0, Math.min(1, value));
  const at = useSharedValue(still ? to : 0);
  useEffect(() => {
    at.value = still ? to : withSpring(to, { duration: 900, dampingRatio: 0.78 });
  }, [at, to, still]);

  const r = size / 2 - (ticks ? 14 : 0) - stroke;
  const around = 2 * Math.PI * r;
  const marks = (Math.PI * 2 * (size / 2 - 4)) / 60;
  const arc = useAnimatedProps(() => ({ strokeDashoffset: around * (1 - Math.max(0, Math.min(1, at.value))) }));
  const turn = useAnimatedStyle(() => ({ opacity: at.value > 0.005 ? 1 : 0, transform: [{ rotate: `${at.value * 360}deg` }] }));
  const bead = stroke * 0.55;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        {ticks && <Circle cx={size / 2} cy={size / 2} r={size / 2 - 4} stroke={p.soft} strokeOpacity={0.5} strokeWidth={5} strokeDasharray={[1.4, marks - 1.4]} fill="none" />}
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={p.faint} strokeOpacity={0.3} strokeWidth={stroke} fill="none" />
        <Arc
          animatedProps={arc}
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeOpacity={to > 0 ? 1 : 0}
          strokeLinecap="round"
          strokeDasharray={[around, around]}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          fill="none"
        />
      </Svg>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center' }, turn]}>
        <View style={{ width: bead, height: bead, borderRadius: bead, marginTop: size / 2 - r - bead / 2, backgroundColor: '#FFFFFF' }} />
      </Animated.View>
      {children}
    </View>
  );
}
