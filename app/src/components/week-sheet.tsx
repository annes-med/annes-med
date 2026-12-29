import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { addDays, DAY_LETTERS, dayName, fullDate, shortDate, weekOf } from '../store/dates';
import { STAGES, type BeastApi } from '../store/use-beast';
import type { TasksApi } from '../store/use-tasks';
import { Left, Right } from './icons';
import { Icon3D, type Icon3DName } from './icon3d';
import { RoundButton } from './round-button';
import { Sheet } from './sheet';
import { Surface, usePalette } from './surface';
import { Txt } from './txt';

const HEIGHT = 120;

/** One week, from Sunday: how much of each day was done. */
export function WeekSheet({ tasks, beast, onClose }: { tasks: TasksApi; beast: BeastApi; onClose: () => void }) {
  const p = usePalette();
  const { today } = tasks;
  const [back, setBack] = useState(0);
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
      title={back === 0 ? 'هذي السمانة' : back === 1 ? 'السمانة اللي فاتت' : 'ملخص السمانة'}
      note={`${shortDate(week[0])} لـ ${shortDate(week[6])}`}
      onClose={onClose}
      side={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <RoundButton label="السمانة اللي قبلها" onPress={() => setBack(back + 1)}>
            <Right size={20} color={p.ink} />
          </RoundButton>
          <RoundButton label="السمانة اللي بعدها" disabled={back === 0} onPress={() => setBack(back - 1)}>
            <Left size={20} color={back === 0 ? p.faint : p.ink} />
          </RoundButton>
        </View>
      }>
      <View style={styles.total}>
        <Txt size={52} weight="light" maxFontSizeMultiplier={1} style={{ lineHeight: 62 }}>
          {total ? Math.round((done / total) * 100) : 0}%
        </Txt>
        <Txt tint={p.soft} style={{ flex: 1 }}>
          {total ? `كملت ${done} من ${total}` : 'ما كاين حتى مهمة في هذي السمانة'}
        </Txt>
      </View>

      <View style={styles.chart}>
        {days.map(({ day, ahead, done: d, total: t }, i) => (
          <View key={day} style={{ flex: 1, alignItems: 'center', gap: 6 }} accessible accessibilityLabel={ahead ? `${fullDate(day)}: مازال` : `${fullDate(day)}: ${d} من ${t}`}>
            <View style={[styles.track, { backgroundColor: ahead ? 'rgba(134,128,180,0.1)' : 'rgba(134,128,180,0.26)' }]}>
              {!ahead && d > 0 && <View style={[styles.fill, { height: Math.max(8, (d / t) * HEIGHT) }]} />}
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
    </Sheet>
  );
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
  fill: { borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: '#6F8CFF' },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 16 },
});
