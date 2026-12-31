import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { addDays, DAY_LETTERS, dayName, fullDate, shortDate, weekOf } from '../store/dates';
import { STAGES, type BeastApi } from '../store/use-beast';
import type { TasksApi } from '../store/use-tasks';
import { Dial } from './dial';
import { Left, Right } from './icons';
import { Icon3D, type Icon3DName } from './icon3d';
import { Rolling } from './rolling';
import { RoundButton } from './round-button';
import { Segmented } from './segmented';
import { Sheet } from './sheet';
import { Surface, usePalette } from './surface';
import { Txt } from './txt';
import { YearMap } from './year-map';

const HEIGHT = 120;

/** One week from Sunday, or the whole year: how much of each day was done. */
export function WeekSheet({ tasks, beast, onClose }: { tasks: TasksApi; beast: BeastApi; onClose: () => void }) {
  const p = usePalette();
  const { today } = tasks;
  const [back, setBack] = useState(0);
  const [view, setView] = useState<'week' | 'year'>('week');
  const week = weekOf(addDays(today, back * -7));
  const days = week.map((day) => ({ day, ahead: day > today, ...tasks.score(day) }));
  const past = days.filter((d) => !d.ahead);
  const done = past.reduce((n, d) => n + d.done, 0);
  const total = past.reduce((n, d) => n + d.total, 0);
  const best = past.filter((d) => d.done > 0).sort((a, b) => b.done / b.total - a.done / a.total || b.done - a.done)[0];
  const stages = past.filter((d) => beast.started && d.day >= beast.start);
  const ticked = stages.reduce((n, d) => n + beast.stagesOn(d.day), 0);

  return (
    <Sheet
      title={view === 'year' ? 'خريطة العام' : back === 0 ? 'هذي السمانة' : back === 1 ? 'السمانة اللي فاتت' : 'ملخص السمانة'}
      note={view === 'year' ? undefined : `${shortDate(week[0])} لـ ${shortDate(week[6])}`}
      onClose={onClose}
      side={
        view === 'week' && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <RoundButton label="السمانة اللي قبلها" onPress={() => setBack(back + 1)}>
              <Right size={20} color={p.ink} />
            </RoundButton>
            <RoundButton label="السمانة اللي بعدها" disabled={back === 0} onPress={() => setBack(back - 1)}>
              <Left size={20} color={back === 0 ? p.faint : p.ink} />
            </RoundButton>
          </View>
        )
      }>
      <Segmented
        role="tab"
        options={[
          { id: 'week', name: 'السمانة' },
          { id: 'year', name: 'العام' },
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'year' ? (
        <YearMap tasks={tasks} beast={beast} />
      ) : (
        <>
      <View style={styles.total}>
        <Dial size={150} stroke={11} ticks value={total ? done / total : 0}>
          <Rolling intro text={`${total ? Math.round((done / total) * 100) : 0}%`} size={26} line={36} weight="medium" />
        </Dial>
        <Txt tint={p.soft} style={{ flex: 1 }}>
          {total ? `كملت ${done} من ${total}` : 'ما كاين حتى مهمة في هذي السمانة'}
        </Txt>
      </View>

      <View style={styles.chart}>
        {days.map(({ day, ahead, done: d, total: t }, i) => (
          <View key={day} style={{ flex: 1, alignItems: 'center', gap: 6 }} accessible accessibilityLabel={ahead ? `${fullDate(day)}: مازال` : `${fullDate(day)}: ${d} من ${t}`}>
            <View style={[styles.track, { backgroundColor: `${p.faint}${ahead ? '1C' : '48'}` }]}>
              {!ahead && d > 0 && <Bar height={Math.max(8, (d / t) * HEIGHT)} delay={i * 55} />}
            </View>
            <Txt size={13} weight={day === today ? 'bold' : 'regular'} tint={day === today ? p.ink : p.soft}>
              {DAY_LETTERS[i]}
            </Txt>
            {/* Digits on both sides of a slash read left to right */}
            <Txt size={13} tint={p.soft} style={{ marginTop: -6 }}>
              {ahead || !t ? ' ' : `\u2066${d}/${t}\u2069`}
            </Txt>
          </View>
        ))}
      </View>

      <Fact icon="trophy" name="أحسن نهار" value={best ? `${dayName(best.day)}، ${best.done} من ${best.total}` : 'مازال'} />
      {beast.started && stages.length > 0 && <Fact icon="flame" name="مراحل كن وحشا" value={`${ticked} من ${stages.length * STAGES.length}`} />}
        </>
      )}
    </Sheet>
  );
}

/** Grows from the floor to its height. */
function Bar({ height, delay }: { height: number; delay: number }) {
  const p = usePalette();
  const at = useSharedValue(0);
  useEffect(() => {
    at.value = withDelay(delay, withSpring(height, { duration: 620, dampingRatio: 0.74 }));
  }, [at, height, delay]);
  const style = useAnimatedStyle(() => ({ height: Math.max(0, at.value) }));
  return <Animated.View style={[styles.fill, { backgroundColor: p.fill }, style]} />;
}

function Fact({ icon, name, value }: { icon: Icon3DName; name: string; value: string }) {
  const p = usePalette();
  return (
    <Surface kind="well" radius={26} style={styles.fact}>
      <Icon3D name={icon} size={32} />
      <Txt tint={p.soft} style={{ flex: 1 }}>
        {name}
      </Txt>
      <Txt weight="medium">{value}</Txt>
    </Surface>
  );
}

const styles = StyleSheet.create({
  total: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  chart: { flexDirection: 'row' },
  track: { width: 22, height: HEIGHT, borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden' },
  fill: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 16 },
});
