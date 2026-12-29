import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Voice } from '../audio/voice-types';
import { fullDate } from '../store/dates';
import type { Draft, Task } from '../store/use-tasks';
import { font, isWeb, MAX_WIDTH } from '../theme';
import { HERS } from '../who';
import { Bell, Trash, Users } from './icons';
import { RoundButton } from './round-button';
import { Segmented } from './segmented';
import { hueStyle, Surface, surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';
import { VoiceField } from './voice-field';

type Props = { task?: Task; day: string; record?: boolean; sharing: boolean; onQuiet: () => void; onSave: (draft: Draft) => void; onRemove: () => void; onClose: () => void };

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

export function TaskSheet({ task, day, record, sharing, onQuiet, onSave, onRemove, onClose }: Props) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState(task?.title ?? '');
  const [time, setTime] = useState(task?.time ?? '');
  const [repeat, setRepeat] = useState<'once' | 'daily'>(task?.daily ? 'daily' : 'once');

  const [remind, setRemind] = useState(task?.remind ?? false);
  const [shared, setShared] = useState(task?.shared ?? false);
  const [voice, setVoice] = useState<Voice | undefined>(task?.voice);
  const [recording, setRecording] = useState(false);

  const at = readTime(time);
  const ok = (title.trim().length > 0 || voice !== undefined) && at !== null && !recording;
  const submit = () => {
    if (!ok) return;
    const daily = repeat === 'daily';
    // Keep the original day unless the kind of task changed
    onSave({ title: title.trim() || 'تسجيل صوتي', daily, date: task && task.daily === daily ? task.date : day, time: at, remind: !!at && remind, voice, shared });
  };
  // Grows with what was said, up to five lines
  const lines = Math.min(5, Math.max(1, Math.ceil(title.length / 32)));
  const input = [styles.input, { color: p.ink }];

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.wrap}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="غلق" onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 24, backgroundColor: p.sheet, boxShadow: p.raised }]}>
          <View style={styles.head}>
            <View>
              <Txt size={22} weight="medium">
                {task ? 'تعديل المهمة' : 'مهمة جديدة'}
              </Txt>
              <Txt size={14} tint={p.soft}>
                {fullDate(day)}
              </Txt>
            </View>
            {task && (
              <RoundButton label="امسح المهمة" onPress={onRemove}>
                <Trash size={20} color={p.accent} />
              </RoundButton>
            )}
          </View>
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
          <VoiceField voice={voice} auto={record} onChange={setVoice} onText={(said) => setTitle((now) => `${now.trim()} ${said}`.trim())} onBusy={setRecording} onQuiet={onQuiet} />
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
          {sharing && !HERS && !task?.by && (
            <Toggle label="زوجتي تشوفها" text={shared ? 'زوجتي تشوفها' : 'ليا وحدي'} icon={Users} on={shared} onChange={setShared} />
          )}
          {at === null && (
            <Txt size={14} tint={p.accent}>
              اكتب الوقت هكذا: 18:30
            </Txt>
          )}
          <Tap style={[ok ? hueStyle('blue', 27) : surfaceStyle(p, 'well', 27), styles.save]} disabled={!ok} haptic onPress={submit}>
            <Txt size={17} weight="medium" tint={ok ? p.ink : p.faint}>
              {task ? 'سجّل' : 'زيد المهمة'}
            </Txt>
          </Tap>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

type ToggleProps = { label: string; text: string; icon: typeof Bell; on: boolean; onChange: (on: boolean) => void };

function Toggle({ label, text, icon: Icon, on, onChange }: ToggleProps) {
  const p = usePalette();
  return (
    <Tap haptic accessibilityRole="switch" accessibilityLabel={label} aria-checked={on} style={styles.remind} onPress={() => onChange(!on)}>
      <Icon size={20} color={on ? p.accent : p.soft} />
      <Txt style={{ flex: 1 }}>{text}</Txt>
      <Surface kind="well" radius={17} style={[styles.track, on && { justifyContent: 'flex-end' }]}>
        <Animated.View layout={LinearTransition.duration(180)} style={[surfaceStyle(p, 'raisedSmall', 13), styles.knob]}>
          <View style={[styles.lamp, { backgroundColor: on ? p.accent : p.faint }]} />
        </Animated.View>
      </Surface>
    </Tap>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(6,3,26,0.6)' },
  sheet: { width: '100%', maxWidth: MAX_WIDTH, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, gap: 18 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
  input: { width: '100%', height: 56, paddingHorizontal: 18, fontFamily: font.regular, fontSize: 17, ...({ outlineStyle: 'none' } as object) },
  title: { paddingVertical: 15, lineHeight: 26, textAlignVertical: 'top' },
  line: { flexDirection: 'row', gap: 12 },
  remind: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  track: { width: 62, height: 34, padding: 4, flexDirection: 'row' },
  knob: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  lamp: { width: 8, height: 8, borderRadius: 4 },
  save: { height: 54, alignItems: 'center', justifyContent: 'center' },
});
