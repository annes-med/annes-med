import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import type { Voice } from '../audio/voice-types';
import { addDays, nearDay, todayKey } from '../store/dates';
import { understand, type Understood } from '../store/understand';
import type { PrayersApi } from '../store/use-prayers';
import type { Draft, Task } from '../store/use-tasks';
import { font, isWeb } from '../theme';
import { Bell, Calendar, Check, Left, Right, Trash } from './icons';
import { RoundButton } from './round-button';
import { Segmented } from './segmented';
import { Sheet } from './sheet';
import { hueStyle, Surface, surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Toggle } from './toggle';
import { Txt } from './txt';
import { VoiceField } from './voice-field';

type Props = { task?: Task; day: string; record?: boolean; prayerClock: PrayersApi['clockOf']; onQuiet: () => void; onSave: (draft: Draft) => void; onRemove: () => void; onClose: () => void };

/** Types the colon itself: 930 → 9:30, 1830 → 18:30. */
const formatTime = (text: string) => {
  const n = text.replace(/\D/g, '').slice(0, 4);
  return n.length < 3 ? n : `${n.slice(0, -2)}:${n.slice(-2)}`;
};

/** HH:MM, undefined when empty, null when it is not a time. */
const readTime = (text: string) => {
  if (!text) return undefined;
  const [h, m = '00'] = text.split(':');
  return Number(h) < 24 && Number(m) < 60 ? `${h.padStart(2, '0')}:${m}` : null;
};

/** What was understood, in a few words; empty when the sentence says nothing about when. */
const inWords = (u: Understood) => [u.daily ? 'كل يوم' : u.date && nearDay(u.date), u.time, u.remind && 'مع تنبيه'].filter(Boolean).join('، ');

export function TaskSheet({ task, day, record, prayerClock, onQuiet, onSave, onRemove, onClose }: Props) {
  const p = usePalette();
  const [title, setTitle] = useState(task?.title ?? '');
  const [time, setTime] = useState(task?.time ?? '');
  const [repeat, setRepeat] = useState<'once' | 'daily'>(task?.daily ? 'daily' : 'once');

  const [remind, setRemind] = useState(task?.remind ?? false);
  const [voice, setVoice] = useState<Voice | undefined>(task?.voice);
  const [recording, setRecording] = useState(false);

  const [date, setDate] = useState(task?.date ?? day);
  const today = todayKey();
  // What a sentence filled in, with the form as it was, to go back to
  const [got, setGot] = useState<{ words: string; back: () => void } | null>(null);
  const [plain, setPlain] = useState(false); // the user wants the words left alone

  const read = (text: string) => understand(text, today, { day: date < today ? today : date, prayer: prayerClock });
  const fill = (said: string, before: string) => {
    const u = read(said);
    const words = inWords(u);
    const whole = `${before} ${said}`.trim();
    if (!words) return setTitle(whole);
    setTitle(`${before} ${u.title}`.trim());
    if (u.date) setDate(u.date);
    if (u.time) setTime(u.time);
    if (u.daily) setRepeat('daily');
    else if (u.date) setRepeat('once');
    if (u.remind) setRemind(true);
    setGot({
      words,
      back: () => {
        setTitle(whole);
        setDate(date);
        setTime(time);
        setRepeat(repeat);
        setRemind(remind);
        setGot(null);
        setPlain(true);
      },
    });
  };
  const guess = !got && !plain && title !== task?.title ? inWords(read(title)) : '';

  const at = readTime(time);
  const ok = (title.trim().length > 0 || voice !== undefined) && at !== null && !recording;
  const submit = () => {
    if (!ok) return;
    const daily = repeat === 'daily';
    // Keep the original day unless the kind of task changed
    onSave({ title: title.trim() || 'تسجيل صوتي', daily, date: task && task.daily !== daily && date === task.date ? day : date, time: at, remind: !!at && remind, voice });
  };
  // Grows with what was said, up to five lines
  const lines = Math.min(5, Math.max(1, Math.ceil(title.length / 32)));
  const input = [styles.input, { color: p.ink }];

  return (
    <Sheet
      title={task ? 'تعديل المهمة' : 'مهمة جديدة'}
      onClose={onClose}
      side={
        task && (
          <RoundButton label="امسح المهمة" onPress={onRemove}>
            <Trash size={20} color={p.accent} />
          </RoundButton>
        )
      }>
      <Surface kind="well" radius={18}>
        <TextInput
          autoFocus={!task && !record}
          value={title}
          onChangeText={setTitle}
          onSubmitEditing={submit}
          returnKeyType="done"
          placeholder="واش لازم تدير؟"
          placeholderTextColor={p.soft}
          accessibilityLabel="اسم المهمة"
          maxLength={600}
          multiline
          numberOfLines={lines}
          submitBehavior="blurAndSubmit"
          // The browser reads an empty field as left-to-right
          style={[input, styles.title, { height: 32 + lines * 26 }, isWeb && { textAlign: 'right' }]}
        />
      </Surface>
      <VoiceField voice={voice} auto={record} onChange={setVoice} hint="قول: فكرني غدوة على 5 ..." onText={(said) => fill(said, title.trim())} onBusy={setRecording} onQuiet={onQuiet} />
      {got && (
        <Animated.View entering={FadeInDown.duration(260)} style={[hueStyle(p, 'teal', 24), styles.got]}>
          <Check size={20} color={p.hues.teal.ink} strokeWidth={2.8} />
          <Txt size={15} weight="medium" tint={p.hues.teal.ink} style={{ flex: 1 }} accessibilityLiveRegion="polite">
            {got.words}
          </Txt>
          <Tap accessibilityLabel="رجعها كيما قلتها" style={styles.back} onPress={got.back}>
            <Txt size={14} tint={p.hues.teal.ink} style={{ textDecorationLine: 'underline' }}>
              رجعها
            </Txt>
          </Tap>
        </Animated.View>
      )}
      {guess !== '' && (
        <Animated.View entering={FadeIn.duration(180)}>
          <Tap haptic accessibilityLabel={`طبق: ${guess}`} style={[surfaceStyle(p, 'raisedSmall', 24), styles.got]} onPress={() => fill(title, '')}>
            <Calendar size={19} color={p.accent} />
            <Txt size={15} style={{ flex: 1 }}>
              {guess}
            </Txt>
            <Txt size={15} weight="medium" tint={p.accent}>
              طبق
            </Txt>
          </Tap>
        </Animated.View>
      )}
      {repeat === 'once' && (
        <View style={styles.date}>
          <RoundButton size={46} label="النهار اللي قبلو" disabled={date <= today} onPress={() => setDate(addDays(date, -1))}>
            <Right size={19} color={date <= today ? p.faint : p.ink} />
          </RoundButton>
          <Txt weight="medium" accessibilityLiveRegion="polite" style={{ flex: 1, textAlign: 'center' }}>
            {nearDay(date)}
          </Txt>
          <RoundButton size={46} label="النهار اللي بعدو" onPress={() => setDate(date < today ? today : addDays(date, 1))}>
            <Left size={19} color={p.ink} />
          </RoundButton>
        </View>
      )}
      <View style={styles.line}>
        <View style={{ flex: 1 }}>
          <Segmented
            height={50}
            options={[
              { id: 'once', name: 'مرة وحدة' },
              { id: 'daily', name: 'كل يوم' },
            ]}
            value={repeat}
            onChange={setRepeat}
          />
        </View>
        <Surface kind="well" radius={18} style={{ width: 104 }}>
          <TextInput
            value={time}
            onChangeText={(t) => setTime(formatTime(t))}
            onSubmitEditing={submit}
            keyboardType="number-pad"
            placeholder="الوقت"
            placeholderTextColor={p.soft}
            accessibilityLabel="الوقت، إذا كاين"
            style={[input, { height: 50, textAlign: 'center' }]}
          />
        </Surface>
      </View>
      {at && (
        <Toggle label="نبهني في الوقت" text={remind ? `نبهني على ${at}` : 'بلا تنبيه'} icon={Bell} on={remind} onChange={setRemind} />
      )}
      {at === null && (
        <Txt size={14} tint={p.accent}>
          اكتب الوقت هكذا: 18:30
        </Txt>
      )}
      <Tap style={[ok ? hueStyle(p, 'key', 27) : surfaceStyle(p, 'well', 27), styles.save]} disabled={!ok} haptic onPress={submit}>
        <Txt size={17} weight="medium" tint={ok ? p.hues.key.ink : p.faint}>
          {task ? 'سجّل' : 'زيد المهمة'}
        </Txt>
      </Tap>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: { width: '100%', height: 56, paddingHorizontal: 18, fontFamily: font.regular, fontSize: 17, ...({ outlineStyle: 'none' } as object) },
  title: { paddingVertical: 15, lineHeight: 26, textAlignVertical: 'top' },
  line: { flexDirection: 'row', gap: 12 },
  got: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 18 },
  back: { height: 48, justifyContent: 'center', paddingHorizontal: 4 },
  date: { flexDirection: 'row', alignItems: 'center' },
  save: { height: 54, alignItems: 'center', justifyContent: 'center' },
});
