import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Rect } from 'react-native-svg';

import { addDays, fullDate, MONTH_NAMES, monthGrid } from '../store/dates';
import { daysText, STAGES, type BeastApi } from '../store/use-beast';
import type { TasksApi } from '../store/use-tasks';
import { Left, Right } from './icons';
import { Rolling } from './rolling';
import { RoundButton } from './round-button';
import { Surface, surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

const GAP = 14;
// One colour for each daily task, always the same one while the list keeps its order
const COLORS = ['#2E8B7A', '#4A6FC4', '#B07A12', '#A0508C', '#6B8E3A', '#7A5AC2'];
/** From nothing done to everything done. */
const STEPS = [0.32, 0.55, 0.78, 1];

type Score = { done: number; total: number };

/** The whole year at once: each day is coloured by how much of it was done, for everything or for one habit. */
export function YearMap({ tasks, beast }: { tasks: TasksApi; beast: BeastApi }) {
  const p = usePalette();
  const { today } = tasks;
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [chosen, setChosen] = useState('all');
  const [picked, setPicked] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const list = useRef<ScrollViewInstance>(null);

  const habits = tasks.tasks.filter((t) => t.daily);
  const habit = habits.find((t) => t.id === chosen);
  const color = habit ? COLORS[habits.indexOf(habit) % COLORS.length] : chosen === 'beast' ? '#D9641E' : p.fill;
  const oldest = Math.min(Number(today.slice(0, 4)), ...tasks.tasks.flatMap((t) => [t.date, t.done[0] ?? t.date]).map((d) => Number(d.slice(0, 4))));

  const { scores, full, longest } = useMemo(() => {
    const done = new Set(habit?.done);
    const of = (day: string): Score => {
      if (habit) return { done: done.has(day) ? 1 : 0, total: habit.date <= day || done.has(day) ? 1 : 0 };
      if (chosen === 'beast') return { done: beast.stagesOn(day), total: day >= beast.start ? STAGES.length : 0 };
      return tasks.score(day);
    };
    const scores = new Map<string, Score>();
    let full = 0;
    let run = 0;
    let longest = 0;
    for (let day = `${year}-01-01`; day <= today && day.startsWith(String(year)); day = addDays(day, 1)) {
      const s = of(day);
      scores.set(day, s);
      const all = s.total > 0 && s.done === s.total;
      if (all) full++;
      run = all ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    return { scores, full, longest };
  }, [habit, chosen, beast, tasks, year, today]);

  const cell = Math.floor(((width - GAP * 2) / 3 / 7) * 10) / 10;
  const now = picked ? scores.get(picked) : undefined;
  const choices = [
    { id: 'all', name: 'كلش', color: p.fill },
    ...(beast.started ? [{ id: 'beast', name: 'كن وحشا', color: '#D9641E' }] : []),
    ...habits.map((t, i) => ({ id: t.id, name: t.title, color: COLORS[i % COLORS.length] })),
  ];

  return (
    <View style={{ gap: 12, flexShrink: 1 }}>
      <View style={styles.head}>
        <RoundButton size={42} label="العام اللي قبلو" disabled={year <= oldest} onPress={() => (setYear(year - 1), setPicked(null))}>
          <Right size={19} color={year <= oldest ? p.faint : p.ink} />
        </RoundButton>
        <Rolling text={String(year)} size={26} line={36} weight="medium" />
        <RoundButton size={42} label="العام اللي بعدو" disabled={String(year) >= today.slice(0, 4)} onPress={() => (setYear(year + 1), setPicked(null))}>
          <Left size={19} color={String(year) >= today.slice(0, 4) ? p.faint : p.ink} />
        </RoundButton>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.choices} accessibilityRole="radiogroup">
        {choices.map((c) => {
          const on = c.id === chosen;
          return (
            <Tap key={c.id} haptic accessibilityRole="radio" aria-checked={on} style={[surfaceStyle(p, on ? 'well' : 'raisedSmall', 21), styles.choice]} onPress={() => setChosen(c.id)}>
              <View style={[styles.dot, { backgroundColor: c.color, transform: [{ scale: on ? 1.35 : 1 }] }]} />
              <Txt size={15} weight={on ? 'medium' : 'regular'} tint={on ? p.ink : p.soft} numberOfLines={1} style={{ maxWidth: 150 }}>
                {c.name}
              </Txt>
            </Tap>
          );
        })}
      </ScrollView>

      {/* Opens on the months being lived, not on January */}
      <ScrollView
        ref={list}
        showsVerticalScrollIndicator={false}
        style={{ flexShrink: 1 }}
        onContentSizeChange={(_, h) => list.current?.scrollTo({ y: today.startsWith(String(year)) ? h * (Math.max(0, Math.floor((Number(today.slice(5, 7)) - 1) / 3) - 1) / 4) : 0, animated: false })}>
        <View style={styles.months} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {cell > 0 &&
            MONTH_NAMES.map((name, m) => (
              <Animated.View key={`${year}-${chosen}-${name}`} entering={FadeIn.duration(260).delay(m * 28)} style={{ width: cell * 7, gap: 4 }}>
                <Txt size={13} tint={p.soft}>
                  {name}
                </Txt>
                <Month first={`${year}-${String(m + 1).padStart(2, '0')}-01`} today={today} scores={scores} cell={cell} color={color} picked={picked} onPick={setPicked} />
              </Animated.View>
            ))}
        </View>
      </ScrollView>

      <View style={styles.legend}>
        <Txt size={14} style={{ flex: 1 }} numberOfLines={1} accessibilityLiveRegion="polite">
          {!picked ? 'اضغط على نهار تشوفو' : !now?.total ? `${fullDate(picked)}: ما كاين والو` : habit ? `${fullDate(picked)}: ${now.done ? 'درتها' : 'ما درتهاش'}` : `${fullDate(picked)}: ${now.done} من ${now.total}`}
        </Txt>
        <Txt size={12} tint={p.soft}>
          قليل
        </Txt>
        {[0, ...STEPS].map((o) => (
          <View key={o} style={{ width: 12, height: 12, borderRadius: 3.5, backgroundColor: o ? color : p.faint, opacity: o || 0.35 }} />
        ))}
        <Txt size={12} tint={p.soft}>
          كلش
        </Txt>
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Fact name={habit ? 'مرات درتها' : 'أيام كاملة'} value={daysText(full)} />
        <Fact name="أطول سلسلة" value={daysText(longest)} />
      </View>
    </View>
  );
}

type MonthProps = { first: string; today: string; scores: Map<string, Score>; cell: number; color: string; picked: string | null; onPick: (day: string) => void };

function Month({ first, today, scores, cell, color, picked, onPick }: MonthProps) {
  const p = usePalette();
  const weeks = monthGrid(first);
  const inside = (d?: string) => d?.slice(0, 7) === first.slice(0, 7);
  const size = cell - 2.4;
  return (
    <Pressable
      accessibilityLabel={`${first.slice(0, 7)}`}
      onPress={(e) => {
        // The browser gives the place of a click under another name
        const { locationX, locationY, offsetX = 0, offsetY = 0 } = e.nativeEvent as typeof e.nativeEvent & { offsetX?: number; offsetY?: number };
        const day = weeks[Math.floor((locationY ?? offsetY) / cell)]?.[6 - Math.floor((locationX ?? offsetX) / cell)];
        if (inside(day) && day <= today) onPick(day);
      }}>
      <View pointerEvents="none">
        <Svg width={cell * 7} height={cell * weeks.length}>
          {weeks.flatMap((days, row) =>
            days.map((d, i) => {
              if (!inside(d)) return null;
              const s = scores.get(d);
              const part = s?.total ? s.done / s.total : 0;
              const step = part === 0 ? 0 : part < 0.4 ? STEPS[0] : part < 0.75 ? STEPS[1] : part < 1 ? STEPS[2] : STEPS[3];
              const ring = d === picked ? p.ink : d === today ? p.accent : undefined;
              return (
                <Rect
                  key={d}
                  x={(6 - i) * cell + 1.2}
                  y={row * cell + 1.2}
                  width={size}
                  height={size}
                  rx={size * 0.28}
                  fill={step ? color : p.faint}
                  fillOpacity={step || (d > today ? 0.14 : 0.35)}
                  stroke={ring}
                  strokeWidth={ring ? 1.6 : 0}
                />
              );
            }),
          )}
        </Svg>
      </View>
    </Pressable>
  );
}

function Fact({ name, value }: { name: string; value: string }) {
  const p = usePalette();
  return (
    <Surface kind="well" radius={22} style={styles.fact}>
      <Txt size={13} tint={p.soft}>
        {name}
      </Txt>
      <Txt weight="medium">{value}</Txt>
    </Surface>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bleed: { marginHorizontal: -24, flexGrow: 0, flexShrink: 0 },
  choices: { gap: 10, paddingHorizontal: 24, paddingVertical: 6 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 42, paddingHorizontal: 16 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  months: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 24 },
  fact: { flex: 1, paddingHorizontal: 16, paddingVertical: 10 },
});
