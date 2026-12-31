import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Burst } from '../components/burst';
import { Calendar } from '../components/calendar';
import { Dial } from '../components/dial';
import { HoldMic } from '../components/hold-mic';
import { Icon3D } from '../components/icon3d';
import { Back, Bell, Fingerprint, Grid, Left, Plus, Right, Trash } from '../components/icons';
import { LinkRow } from '../components/link-row';
import { QuickVoice, useQuickVoice } from '../components/quick-voice';
import { Rolling } from '../components/rolling';
import { RoundButton } from '../components/round-button';
import { Segmented } from '../components/segmented';
import { Sortable } from '../components/sortable';
import { hueStyle, onHue, PaletteContext, Surface, surfaceStyle, usePalette } from '../components/surface';
import { Tap } from '../components/tap';
import { TaskSheet } from '../components/task-sheet';
import { Toggle } from '../components/toggle';
import { Txt } from '../components/txt';
import { Undo } from '../components/undo';
import { VoiceButton } from '../components/voice-button';
import { WeekSheet } from '../components/week-sheet';
import { WidgetCard } from '../components/widget-card';
import { addDays, addMonths, dayName, dayNumber, monthName } from '../store/dates';
import { phoneApps } from '../store/phone-apps';
import { openSettings } from '../store/reminders';
import { daysText, type BeastApi } from '../store/use-beast';
import { VOICE_TITLE, type Task } from '../store/task';
import { understand, whenText } from '../store/understand';
import { streak, type TasksApi } from '../store/use-tasks';
import type { LockApi } from '../store/use-lock';
import type { PrayersApi } from '../store/use-prayers';
import type { WidgetData } from '../store/widget-plan';

const summary = (left: number, total: number) => {
  if (total === 0) return 'ما كاين والو';
  if (left === 0) return 'كملت كامل المهام';
  if (left === 1) return total === 1 ? 'مهمة وحدة' : 'بقات مهمة وحدة';
  return left === total ? `${total} مهام` : `بقاو ${left} من ${total}`;
};

type TodayProps = {
  api: TasksApi;
  beast: BeastApi;
  lock: LockApi;
  widget: WidgetData;
  prayerClock: PrayersApi['clockOf'];
  bottom: number;
  /** The widget asked for a new voice task; `onRecord` says it is taken care of. */
  record: boolean;
  onRecord: () => void;
  onQuiet: () => void;
  onApps: () => void;
  /** No wilaya yet, so no prayer can ring. */
  noPrayers: boolean;
  onPrayers: () => void;
};

export function Today({ api, beast, lock, widget, prayerClock, bottom, record, onRecord, onQuiet, onApps, noPrayers, onPrayers }: TodayProps) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { today } = api;
  const [picked, setPicked] = useState<string | null>(null); // null follows today past midnight
  const [view, setView] = useState<'week' | 'month'>('week');
  const [sheet, setSheet] = useState<{ task?: Task } | null>(null);
  const [removed, setRemoved] = useState<{ task: Task; index: number } | null>(null);
  const [week, setWeek] = useState(false);
  const [won, setWon] = useState(0); // counts the times a day was finished, for its confetti

  const day = picked ?? today;
  const select = (d: string) => setPicked(d === today ? null : d);
  const jump = (n: number) => select(view === 'month' ? addMonths(day, n) : addDays(day, n * 7));
  const list = api.forDay(day);

  const home = day < today ? today : day; // a new task is not put on a day that is over
  const latest = useRef(api);
  latest.current = api;
  const voice = useQuickVoice({
    kind: 'task',
    onQuiet,
    onVoice: (made) => {
      setRemoved(null);
      setPicked(home === today ? null : home);
      return api.put({ title: VOICE_TITLE, daily: false, date: home, voice: made });
    },
    onText: (id, text) => {
      const task = latest.current.tasks.find((t) => t.id === id);
      // It may have been changed or deleted in the meantime
      if (task?.title !== VOICE_TITLE) return `تكتبت: ${text}`;
      const u = understand(text, today, { day: task.date, prayer: prayerClock });
      const date = u.date ?? task.date;
      latest.current.put({ title: u.title, daily: u.daily, date, time: u.time, remind: u.remind, voice: task.voice }, id);
      if (!u.daily) select(date);
      const when = whenText({ ...u, date });
      return `${u.title}، ${when}`;
    },
  });
  const { beginFree } = voice;
  useEffect(() => {
    if (!record) return;
    beginFree();
    onRecord();
    // Once for each time the widget asks
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [record, onRecord]);

  const remove = (task: Task) => {
    voice.clear();
    setRemoved({ task, index: api.tasks.findIndex((t) => t.id === task.id) });
    api.remove(task.id);
  };
  const left = list.filter((t) => !t.done.includes(day)).length;
  const toggle = (task: Task) => {
    if (left === 1 && !task.done.includes(day)) setWon(won + 1);
    api.toggle(task.id, day);
  };
  const timed = list.filter((t) => t.time).length; // these come first, by their hour
  const reorder = (from: number, to: number) => {
    const ids = list.map((t) => t.id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    api.reorder(ids);
  };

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
            <Rolling text={String(dayNumber(day))} size={92} line={104} weight={p.flat ? 'bold' : 'light'} tint={p.flat ? p.accent : p.ink} />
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
              <View>
                <Dial size={38} stroke={6} value={list.length ? 1 - left / list.length : 0} />
                {won > 0 && left === 0 && list.length > 0 && <Burst key={won} reach={96} count={26} />}
              </View>
              <Txt size={15} tint={list.length ? p.ink : p.soft}>
                {api.ready ? summary(left, list.length) : ''}
              </Txt>
            </Surface>
            <HoldMic size={54} label="زيد مهمة بصوتك" hold={voice.hold} />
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

        {noPrayers && (
          <Tap style={[surfaceStyle(p, 'raisedSmall', 22), styles.blocked]} onPress={onPrayers}>
            <Icon3D name="mosque" size={34} />
            <Txt size={15} style={{ flex: 1 }}>
              اختار ولايتك باش يجيك التكبير قبل كل صلاة.
            </Txt>
            <Left size={18} color={p.soft} />
          </Tap>
        )}

        <View style={styles.list}>
          <Sortable items={list} idOf={(t) => t.id} gap={16} first={timed} onMove={reorder}>
            {(task, grip) => <Row task={task} grip={grip} day={day} today={today} onToggle={() => toggle(task)} onEdit={() => setSheet({ task })} onRemove={() => remove(task)} />}
          </Sortable>
          {api.ready && list.length === 0 && (
            <Txt tint={p.soft} style={{ textAlign: 'center', paddingTop: 14 }}>
              نهار فارغ. اضغط على +، ولا خليك ضاغط على الميكروفون واهدر.
            </Txt>
          )}
        </View>

        <View style={styles.extras}>
          <LinkRow icon={<Icon3D name="chart" size={36} />} title="ملخص السمانة والعام" onPress={() => setWeek(true)} />
          {phoneApps && <LinkRow icon={<Grid size={26} color={p.accent} style={{ marginHorizontal: 5 }} />} title="رتب تطبيقات هاتفك" onPress={onApps} />}
          <WidgetCard data={widget} today={today} />
          <Surface kind="raised" radius={30} style={styles.lock}>
            <Toggle
              label="افتح التطبيق بالبصمة"
              text={lock.can ? 'افتح التطبيق بالبصمة' : 'زيد بصمة في إعدادات الهاتف باش تقفل التطبيق'}
              icon={Fingerprint}
              on={lock.on}
              onChange={(on) => lock.can && lock.change(on)}
            />
          </Surface>
        </View>
      </ScrollView>
      {week && <WeekSheet tasks={api} beast={beast} onClose={() => setWeek(false)} />}

      {removed && (
        <Undo
          key={removed.task.id}
          bottom={bottom}
          text={`${removed.task.daily ? 'تمسحت من كل الأيام' : 'تمسحت'}: ${removed.task.title}`}
          onGone={() => setRemoved(null)}
          onUndo={() => {
            api.restore(removed.task, removed.index);
            setRemoved(null);
          }}
        />
      )}

      <QuickVoice voice={voice} bottom={bottom} onEdit={(id) => setSheet({ task: api.tasks.find((t) => t.id === id) })} />

      {sheet && (
        <TaskSheet
          task={sheet.task}
          day={day}
          prayerClock={prayerClock}
          onQuiet={onQuiet}
          onClose={() => setSheet(null)}
          onSave={(draft) => {
            api.put(draft, sheet.task?.id);
            // Goes to the day the task was put on, so it is seen there
            if (!draft.daily && draft.date !== day) select(draft.date < today ? today : draft.date);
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

type RowProps = { task: Task; /** Lifts the row to move it. */ grip: ReactNode; day: string; today: string; onToggle: () => void; onEdit: () => void; onRemove: () => void };

function Row({ task, grip, day, today, onToggle, onEdit, onRemove }: RowProps) {
  const p = usePalette();
  const done = task.done.includes(day);
  const future = day > today;
  const [ticked, setTicked] = useState(0); // ticked here and now, so it is worth a show
  const run = task.daily ? streak(task, today) : 0;
  const late = !task.daily && !done && task.date < today;
  const note = late ? 'متأخرة' : task.daily ? (run > 1 ? `كل يوم، ${daysText(run)} ورا بعض` : 'كل يوم') : '';
  const hue = late ? 'red' : task.daily ? 'teal' : task.time ? 'blue' : 'gold';
  const q = done ? p : onHue(p, hue);

  return (
    <Animated.View layout={LinearTransition.duration(220)} style={styles.row}>
      <Tap
        haptic
        disabled={future}
        accessibilityRole="checkbox"
        accessibilityLabel={task.title}
        aria-checked={done}
        style={[surfaceStyle(p, 'raisedSmall', 26), styles.check, future && { opacity: 0.5 }]}
        onPress={() => {
          if (!done) setTicked(ticked + 1);
          onToggle();
        }}>
        {done ? (
          <View>
            <Animated.View key={ticked} entering={ticked ? ZoomIn.springify().damping(9).stiffness(220) : undefined}>
              <Icon3D name="done" size={38} />
            </Animated.View>
            {ticked > 0 && <Burst key={`burst-${ticked}`} />}
          </View>
        ) : (
          <View />
        )}
      </Tap>
      <PaletteContext.Provider value={q}>
        <View style={[done ? surfaceStyle(p, 'well', 30) : hueStyle(p, hue, 30), styles.pill]}>
          <Tap style={styles.title} accessibilityLabel={`تعديل: ${task.title}`} onPress={onEdit}>
            <Txt size={17} tint={done ? q.soft : q.ink} style={done && { textDecorationLine: 'line-through' }}>
              {task.title}
            </Txt>
            {note !== '' && (
              <Txt size={13} tint={done ? q.faint : q.soft}>
                {note}
              </Txt>
            )}
          </Tap>
          {task.voice && <VoiceButton voice={task.voice} title={task.title} />}
          {task.time && (
            <View style={styles.time}>
              {task.remind && !done && !late && <Bell size={15} color={q.accent} />}
              <Txt size={16} weight="medium" tint={done ? q.soft : q.ink}>
                {task.time}
              </Txt>
            </View>
          )}
          {done && (
            <Animated.View entering={ticked ? FadeIn.duration(180) : undefined}>
              <Tap haptic accessibilityLabel={`امسح: ${task.title}`} style={styles.trash} onPress={onRemove}>
                <Trash size={20} color={q.soft} />
              </Tap>
            </Animated.View>
          )}
          {!done && grip}
        </View>
      </PaletteContext.Provider>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 18, padding: 20, gap: 16 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 46 },
  date: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  month: { flexDirection: 'row', alignItems: 'center', marginTop: -4 },
  arrow: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
  summary: { flex: 1, height: 54, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 12, paddingRight: 8 },
  list: { paddingHorizontal: 18, paddingTop: 26, gap: 16 },
  extras: { paddingHorizontal: 18, paddingTop: 34, gap: 24 },
  lock: { paddingHorizontal: 18, paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  pill: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 20, paddingVertical: 7 },
  title: { flex: 1, minHeight: 46, justifyContent: 'center', alignItems: 'flex-start' },
  time: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  blocked: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 24, marginTop: 24, paddingHorizontal: 18, paddingVertical: 12 },
  trash: { width: 44, height: 46, alignItems: 'center', justifyContent: 'center' },
});
