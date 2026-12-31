import * as Haptics from 'expo-haptics';
import { useRef, useState, type ReactNode } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';

import { isWeb } from '../theme';
import { Grip } from './icons';
import { usePalette } from './surface';

const LAND = 200;
const EASE = Easing.bezier(0.23, 1, 0.32, 1);
const tap = () => !isWeb && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

type Props<T> = {
  items: T[];
  idOf: (item: T) => string;
  gap: number;
  /** Items before this one keep their place. */
  first: number;
  onMove: (from: number, to: number) => void;
  children: (item: T, grip: ReactNode) => ReactNode;
};

/** Rows that are lifted by their grip, tilt in the hand, and make room for each other. */
export function Sortable<T>(props: Props<T>) {
  // Drawn anew after each move, already in the new order: nothing is left to slide back
  const [turn, setTurn] = useState(0);
  return (
    <Rows
      key={turn}
      {...props}
      onMove={(from, to) => {
        props.onMove(from, to);
        setTurn(turn + 1);
      }}
    />
  );
}

function Rows<T>({ items, idOf, gap, first, onMove, children }: Props<T>) {
  const boxes = useRef<Record<string, { y: number; h: number }>>({});
  const [held, setHeld] = useState<number | null>(null);
  const from = useSharedValue(-1);
  const to = useSharedValue(-1);
  const dy = useSharedValue(0);
  const lift = useSharedValue(0);
  const room = useSharedValue(0); // what the lifted row leaves open
  const hand = useRef({ py: 0, at: -1, to: -1 });
  const box = (i: number) => boxes.current[idOf(items[i])] ?? { y: 0, h: 0 };

  const grab = (i: number, e: GestureResponderEvent) => {
    if (hand.current.at >= 0) return;
    hand.current = { py: e.nativeEvent.pageY, at: i, to: i };
    room.value = box(i).h + gap;
    dy.value = 0;
    from.value = i;
    to.value = i;
    lift.value = withSpring(1, { duration: 300, dampingRatio: 0.7 });
    setHeld(i);
    tap();
  };
  const move = (i: number, e: GestureResponderEvent) => {
    if (hand.current.at !== i || held !== i) return;
    const me = box(i);
    const low = box(first).y - me.y;
    const high = box(items.length - 1).y + box(items.length - 1).h - me.h - me.y;
    const d = Math.max(low - 14, Math.min(high + 14, e.nativeEvent.pageY - hand.current.py));
    dy.value = d;
    let next = i;
    for (let k = i + 1; k < items.length; k++) if (me.y + me.h + d > box(k).y + box(k).h / 2) next = k;
    for (let k = i - 1; k >= first; k--) if (me.y + d < box(k).y + box(k).h / 2) next = k;
    if (next !== hand.current.to) {
      hand.current.to = next;
      to.value = next;
    }
  };
  const drop = (i: number) => {
    if (hand.current.at !== i) return;
    const next = hand.current.to;
    const me = box(i);
    const end = next > i ? box(next).y + box(next).h - me.h - me.y : box(next).y - me.y;
    dy.value = withTiming(end, { duration: LAND, easing: EASE });
    lift.value = withTiming(0, { duration: LAND, easing: EASE });
    tap();
    setTimeout(() => {
      if (next !== i) return onMove(i, next);
      hand.current.at = -1;
      from.value = -1;
      dy.value = 0;
      setHeld(null);
    }, LAND + 30);
  };

  return (
    <View style={{ gap }}>
      {items.map((item, i) => (
        <View key={idOf(item)} style={{ zIndex: held === i ? 2 : 0 }} onLayout={(e) => (boxes.current[idOf(item)] = { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height })}>
          <Lifted index={i} from={from} to={to} dy={dy} lift={lift} room={room}>
            {children(
              item,
              i >= first && items.length - first > 1 ? (
                <Handle onGrab={(e) => grab(i, e)} onMove={(e) => move(i, e)} onDrop={() => drop(i)} onStep={(n) => i + n >= first && i + n < items.length && onMove(i, i + n)} />
              ) : null,
            )}
          </Lifted>
        </View>
      ))}
    </View>
  );
}

type Moving = Record<'from' | 'to' | 'dy' | 'lift' | 'room', SharedValue<number>>;

function Lifted({ index, from, to, dy, lift, room, children }: Moving & { index: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    if (from.value === index) return { transform: [{ translateY: dy.value }, { rotate: `${lift.value * -2.6}deg` }, { scale: 1 + lift.value * 0.035 }] };
    if (from.value < 0) return { transform: [{ translateY: 0 }, { rotate: '0deg' }, { scale: 1 }] };
    const shift = index > from.value && index <= to.value ? -room.value : index < from.value && index >= to.value ? room.value : 0;
    return { transform: [{ translateY: withSpring(shift, { duration: 380, dampingRatio: 0.76 }) }, { rotate: '0deg' }, { scale: 1 }] };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

function Handle({ onGrab, onMove, onDrop, onStep }: { onGrab: (e: GestureResponderEvent) => void; onMove: (e: GestureResponderEvent) => void; onDrop: () => void; onStep: (n: number) => void }) {
  const p = usePalette();
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="بدل الترتيب: شد واسحب"
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onStep(e.nativeEvent.actionName === 'increment' ? -1 : 1)}
      style={[{ width: 40, height: 46, alignItems: 'center', justifyContent: 'center', marginLeft: -12 }, isWeb && ({ touchAction: 'none', cursor: 'grab' } as object)]}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={onGrab}
      onResponderMove={onMove}
      onResponderRelease={onDrop}
      onResponderTerminate={onDrop}>
      <Grip size={19} color={p.soft} />
    </View>
  );
}
