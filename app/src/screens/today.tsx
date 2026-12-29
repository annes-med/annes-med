import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useVoice } from '../audio/voice-player';
import { clock, type Voice } from '../audio/voice-types';
import { Calendar } from '../components/calendar';
import { Back, Bell, Left, Mic, Pause, Play, Plus, Right, Trash } from '../components/icons';
import { RoundButton } from '../components/round-button';
import { Segmented } from '../components/segmented';
import { Icon3D } from '../components/icon3d';
import { hueStyle, Surface, surfaceStyle, usePalette } from '../components/surface';
import { Tap } from '../components/tap';
import { TaskSheet } from '../components/task-sheet';
import { Txt } from '../components/txt';
import { addDays, addMonths, dayName, dayNumber, monthName } from '../store/dates';
import { openSettings } from '../store/reminders';
import { HERS } from '../who';
import { streak, type Task, type TasksApi } from '../store/use-tasks';

const summary = (left: number, total: number) => {
  if (total === 0) return 'ما كاين والو';
  if (left === 0) return 'كملت كامل المهام';
  if (left === 1) return total === 1 ? 'مهمة وحدة' : 'بقات مهمة وحدة';
  return left === total ? `${total} مهام` : `بقاو ${left} من ${total}`;
};

export function Today({ api, bottom, onQuiet }: { api: TasksApi; bottom: number; onQuiet: () => void }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { today } = api;
  const [picked, setPicked] = useState<string | null>(null); // null follows today past midnight
  const [view, setView] = useState<'week' | 'month'>('week');
  const [sheet, setSheet] = useState<{ task?: Task; record?: boolean } | null>(null);
  const [removed, setRemoved] = useState<{ task: Task; index: number } | null>(null);

  const day = picked ?? today;
  const select = (d: string) => setPicked(d === today ? null : d);
  const jump = (n: number) => select(view === 'month' ? addMonths(day, n) : addDays(day, n * 7));
  const list = api.forDay(day);
  const remove = (task: Task) => {
    setRemoved({ task, index: api.tasks.findIndex((t) => t.id === task.id) });
    api.remove(task.id);
  };
  const left = list.filter((t) => !t.done.includes(day)).length;

  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), 6000);
    return () => clearTimeout(timer);
  }, [removed]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: bottom + 90 }} showsVerticalScrollIndicator={false}>
        <Surface kind="raised" radius={34} style={styles.card}>
          <View style={styles.between}>
            <View style={{ width: 190 }}>
              <Segmented
                options={[
                  { id: 'week', name: 'أسبوع' },
                  { id: 'month', name: 'شهر' },
                ]}
                value={view}
                onChange={setView}
              />
            </View>
            {day !== today && (
              <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)}>
                <RoundButton size={46} label="ارجع لليوم" onPress={() => setPicked(null)}>
                  <Back size={19} color={p.accent} />
                </RoundButton>
              </Animated.View>
            )}
          </View>

          <View style={styles.date}>
            <Animated.View key={day} entering={FadeIn.duration(320)}>
              <Txt size={92} weight="light" maxFontSizeMultiplier={1} style={styles.number}>
                {dayNumber(day)}
              </Txt>
            </Animated.View>
            <View style={{ alignItems: 'flex-end' }}>
              <Txt size={21} weight="medium" accessibilityRole="header" style={{ paddingHorizontal: 12 }}>
                {dayName(day)}
              </Txt>
              <View style={styles.month}>
                <Tap accessibilityLabel={view === 'month' ? 'الشهر اللي فات' : 'السمانة اللي فاتت'} style={styles.arrow} onPress={() => jump(-1)}>
                  <Right size={19} color={p.soft} />
                </Tap>
                <Txt size={15} tint={p.soft}>
                  {monthName(day)}
                </Txt>
                <Tap accessibilityLabel={view === 'month' ? 'الشهر الجاي' : 'السمانة الجاية'} style={styles.arrow} onPress={() => jump(1)}>
                  <Left size={19} color={p.soft} />
                </Tap>
              </View>
            </View>
          </View>

          <Calendar selected={day} today={today} month={view === 'month'} marks={api.marks} onSelect={select} />

          <View style={[styles.between, { gap: 14 }]}>
            <Surface kind="well" radius={27} style={styles.summary}>
              <View style={[styles.bar, { backgroundColor: list.length ? p.accent : p.faint }]} />
              <Txt size={15} tint={list.length ? p.ink : p.soft}>
                {api.ready ? summary(left, list.length) : ''}
              </Txt>
            </Surface>
            <RoundButton size={54} label="زيد مهمة بصوتك" onPress={() => setSheet({ record: true })}>
              <Mic size={22} color={p.ink} />
            </RoundButton>
            <RoundButton size={54} label="زيد مهمة" onPress={() => setSheet({})}>
              <Plus size={24} color={p.ink} />
            </RoundButton>
          </View>
        </Surface>

        {api.remindersBlocked && (
          <Tap style={[surfaceStyle(p, 'raisedSmall', 22), styles.blocked]} onPress={openSettings}>
            <Bell size={20} color={p.accent} />
            <Txt size={15} style={{ flex: 1 }}>
              التنبيهات محبوسة في الهاتف. اضغط هنا وشعلها من الإعدادات.
            </Txt>
          </Tap>
        )}

        {HERS && api.sharing && (
          <Txt size={14} tint={p.soft} style={{ textAlign: 'center', paddingTop: 22, paddingHorizontal: 24 }}>
            مشتركة: كلش هنا يبان ثاني عند زوجك.
          </Txt>
        )}

        <View style={styles.list}>
          {list.map((task) => (
            <Row key={task.id} task={task} day={day} today={today} onToggle={() => api.toggle(task.id, day)} onEdit={() => setSheet({ task })} onRemove={() => remove(task)} />
          ))}
          {api.ready && list.length === 0 && (
            <Txt tint={p.soft} style={{ textAlign: 'center', paddingTop: 14 }}>
              نهار فارغ. اضغط على + باش تزيد مهمة.
            </Txt>
          )}
        </View>
      </ScrollView>

      {removed && (
        <Animated.View entering={FadeIn} exiting={FadeOut} style={[surfaceStyle(p, 'bar', 28), styles.toast, { bottom: bottom + 14 }]}>
          <Txt size={15} numberOfLines={1} style={{ flex: 1 }}>
            {removed.task.daily ? 'تمسحت من كل الأيام' : 'تمسحت'}: {removed.task.title}
          </Txt>
          <Tap
            style={styles.undo}
            onPress={() => {
              api.restore(removed.task, removed.index);
              setRemoved(null);
            }}>
            <Txt weight="medium" tint={p.accent}>
              رجّعها
            </Txt>
          </Tap>
        </Animated.View>
      )}

      {sheet && (
        <TaskSheet
          task={sheet.task}
          day={day}
          record={sheet.record}
          sharing={api.sharing}
          onQuiet={onQuiet}
          onClose={() => setSheet(null)}
          onSave={(draft) => {
            api.put(draft, sheet.task?.id);
            setSheet(null);
          }}
          onRemove={() => {
            remove(sheet.task!);
            setSheet(null);
          }}
        />
      )}
    </View>
  );
}

type RowProps = { task: Task; day: string; today: string; onToggle: () => void; onEdit: () => void; onRemove: () => void };

function Row({ task, day, today, onToggle, onEdit, onRemove }: RowProps) {
  const p = usePalette();
  const done = task.done.includes(day);
  const future = day > today;
  const run = task.daily ? streak(task, today) : 0;
  const late = !task.daily && !done && task.date < today;
  const from = task.by === 'her' ? 'من زوجتي' : task.by === 'him' ? 'من زوجي' : !HERS && task.shared ? 'مشتركة' : '';
  const kind = late ? 'متأخرة' : task.daily ? (run > 1 ? `كل يوم، ${run} أيام ورا بعض` : 'كل يوم') : '';
  const hue = late ? 'red' : task.by ? 'pink' : task.daily ? 'teal' : task.time ? 'blue' : 'gold';
  const note = [kind, from].filter(Boolean).join('، ');

  return (
    <Animated.View layout={LinearTransition.duration(220)} style={styles.row}>
      <Tap
        haptic
        disabled={future}
        accessibilityRole="checkbox"
        accessibilityLabel={task.title}
        aria-checked={done}
        style={[surfaceStyle(p, 'raisedSmall', 26), styles.check, future && { opacity: 0.5 }]}
        onPress={onToggle}>
        {done ? (
          <Animated.View entering={FadeIn.duration(160)}>
            <Icon3D name="done" size={38} />
          </Animated.View>
        ) : (
          <View />
        )}
      </Tap>
      <View style={[done ? surfaceStyle(p, 'well', 30) : hueStyle(hue, 30), styles.pill]}>
      <Tap style={styles.title} accessibilityLabel={`تعديل: ${task.title}`} onPress={onEdit}>
        <Txt size={17} tint={done ? p.soft : p.ink} style={done && { textDecorationLine: 'line-through' }}>
          {task.title}
        </Txt>
        {note !== '' && (
          <Txt size={13} tint={done ? p.faint : 'rgba(246,244,255,0.8)'}>
            {note}
          </Txt>
        )}
      </Tap>
      {task.voice && <VoiceButton voice={task.voice} title={task.title} />}
      {task.time && (
        <View style={styles.time}>
          {task.remind && !done && !late && <Bell size={15} color={p.accent} />}
          <Txt size={16} weight="medium" tint={done ? p.soft : p.ink}>
            {task.time}
          </Txt>
        </View>
      )}
      {done && (
        <Animated.View entering={FadeIn.duration(180)}>
          <Tap haptic accessibilityLabel={`امسح: ${task.title}`} style={styles.trash} onPress={onRemove}>
            <Trash size={20} color={p.soft} />
          </Tap>
        </Animated.View>
      )}
      </View>
    </Animated.View>
  );
}

function VoiceButton({ voice, title }: { voice: Voice; title: string }) {
  const p = usePalette();
  const { playing, toggle } = useVoice(voice.id);
  const Icon = playing ? Pause : Play;
  return (
    <Tap haptic accessibilityLabel={`${playing ? 'وقف' : 'اسمع'}: ${title}`} style={[surfaceStyle(p, playing ? 'well' : 'raisedSmall', 20), styles.voice]} onPress={toggle}>
      <Icon size={14} color={p.accent} fill={p.accent} />
      <Txt size={14}>{clock(voice.seconds)}</Txt>
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 18, padding: 20, gap: 16 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 46 },
  date: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  number: { lineHeight: 104, letterSpacing: -3 },
  month: { flexDirection: 'row', alignItems: 'center', marginTop: -4 },
  arrow: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
  summary: { flex: 1, height: 54, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  bar: { width: 3, height: 20, borderRadius: 2 },
  list: { paddingHorizontal: 18, paddingTop: 26, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  pill: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 20, paddingVertical: 7 },
  title: { flex: 1, minHeight: 46, justifyContent: 'center', alignItems: 'flex-start' },
  voice: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 12 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  blocked: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 24, marginTop: 24, paddingHorizontal: 18, paddingVertical: 12 },
  trash: { width: 44, height: 46, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', left: 24, right: 24, height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18 },
  undo: { height: 48, justifyContent: 'center', paddingHorizontal: 8 },
});
