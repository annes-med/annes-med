import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, TextInput, View } from 'react-native';

import { saveKey, transcribe, useWritingOn, type Transcript } from '../audio/transcribe';
import { useRecorder } from '../audio/voice';
import { stopVoice, useVoice } from '../audio/voice-player';
import { clock, type Voice } from '../audio/voice-types';
import { openSettings } from '../store/reminders';
import { font, isWeb } from '../theme';
import { Check, Close, Mic, Pause, Play, Trash, Write } from './icons';
import { RoundButton } from './round-button';
import { Surface, surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

const BARS = 26;
const KEYS_PAGE = 'https://elevenlabs.io/app/settings/api-keys';
const PROBLEMS = {
  key: 'المفتاح ما قبلوهش. الصق مفتاح جديد.',
  credit: 'رصيد ElevenLabs كمل. التسجيل راه محفوظ.',
  network: 'ما قدرتش نكتب. شوف الأنترنت وعاود، التسجيل راه محفوظ.',
  empty: 'ما سمعتش كلام في التسجيل.',
};

type Props = {
  voice?: Voice;
  onChange: (voice?: Voice) => void;
  /** What was said, as text. */
  onText: (text: string) => void;
  /** Start recording as soon as the field appears. */
  auto?: boolean;
  /** What to say, when speech is written down. */
  hint?: string;
  onBusy: (busy: boolean) => void;
  /** Silence other sounds before recording. */
  onQuiet: () => void;
};

/** Records one voice note, writes down what it says, then plays or removes it. */
export function VoiceField({ voice, onChange, onText, auto, hint = 'اهدر ونكتبلك', onBusy, onQuiet }: Props) {
  const p = usePalette();
  const recorder = useRecorder();
  const canWrite = useWritingOn();
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [writing, setWriting] = useState(false);
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null);
  const [askKey, setAskKey] = useState(false);
  const [refused, setRefused] = useState(false);
  const busy = useRef(false);

  const start = async () => {
    if (busy.current) return;
    busy.current = true;
    stopVoice();
    onQuiet();
    const ok = await recorder.start().catch(() => false);
    busy.current = false;
    setRefused(!ok);
    if (!ok) return;
    setProblem(null);
    setStartedAt(Date.now());
    onBusy(true);
  };

  const write = async (id: string) => {
    setWriting(true);
    setProblem(null);
    onBusy(true);
    const result: Transcript = await transcribe(id);
    setWriting(false);
    onBusy(false);
    if ('problem' in result) {
      setProblem(result.problem);
      setAskKey(result.problem === 'key');
    } else if (result.text) onText(result.text);
    else setProblem('empty');
  };

  const finish = async (keep: boolean) => {
    if (busy.current || startedAt === null) return;
    busy.current = true;
    const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const id = keep ? await recorder.stop().catch(() => null) : (await recorder.cancel().catch(() => {}), null);
    busy.current = false;
    setStartedAt(null);
    onBusy(false);
    if (!id) return;
    onChange({ id, seconds });
    if (canWrite) write(id);
  };

  useEffect(() => {
    if (auto) start();
    return stopVoice;
    // Only when the field first appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (startedAt !== null) {
    return (
      <Surface kind="well" radius={29} style={styles.row}>
        <RoundButton size={46} label="ألغي التسجيل" onPress={() => finish(false)}>
          <Close size={20} color={p.soft} />
        </RoundButton>
        <Wave level={recorder.level} startedAt={startedAt} />
        <RoundButton size={46} label="كمل التسجيل" onPress={() => finish(true)}>
          <Check size={21} color={p.accent} strokeWidth={2.6} />
        </RoundButton>
      </Surface>
    );
  }

  return (
    <View style={{ gap: 10 }}>
      {voice ? (
        <Recorded
          voice={voice}
          writing={writing}
          onWrite={() => (canWrite ? write(voice.id) : setAskKey(true))}
          onRemove={() => {
            setProblem(null);
            onChange(undefined);
          }}
        />
      ) : (
        <Surface kind="well" radius={29} style={styles.row}>
          <RoundButton size={46} label="سجل بصوتك" onPress={start}>
            <Mic size={21} color={p.accent} />
          </RoundButton>
          <Txt size={15} tint={p.soft} style={{ flex: 1 }} numberOfLines={1}>
            {canWrite ? hint : 'سجل بصوتك'}
          </Txt>
        </Surface>
      )}
      {problem && (
        <Txt size={14} tint={p.accent}>
          {PROBLEMS[problem]}
        </Txt>
      )}
      {askKey && (
        <KeyForm
          onSave={(key) => {
            saveKey(key);
            setAskKey(false);
            if (voice) write(voice.id);
          }}
        />
      )}
      {refused && (
        <Tap disabled={isWeb} onPress={openSettings}>
          <Txt size={14} tint={p.accent}>
            {isWeb ? 'الميكروفون ما يخدمش هنا. افتح الرابط في Chrome واسمح للميكروفون.' : 'الميكروفون محبوس. اضغط هنا وشعلو من الإعدادات.'}
          </Txt>
        </Tap>
      )}
    </View>
  );
}

/** The voice as moving bars, newest beside the clock. */
function Wave({ level, startedAt }: { level: () => number; startedAt: number }) {
  const p = usePalette();
  const [bars, setBars] = useState<number[]>(() => Array(BARS).fill(0));
  useEffect(() => {
    const timer = setInterval(() => setBars((old) => [...old.slice(1), level()]), 90);
    return () => clearInterval(timer);
  }, [level]);
  return (
    <>
      <View style={styles.wave} accessibilityLabel="راني نسجل">
        {bars.map((v, i) => (
          <View key={i} style={{ width: 3, borderRadius: 2, height: 4 + v * 30, backgroundColor: v > 0.05 ? p.accent : p.faint }} />
        ))}
      </View>
      <Txt weight="medium" style={styles.clock}>
        {clock(Math.max(0, Date.now() - startedAt) / 1000)}
      </Txt>
    </>
  );
}

function Recorded({ voice, writing, onWrite, onRemove }: { voice: Voice; writing: boolean; onWrite: () => void; onRemove: () => void }) {
  const p = usePalette();
  const { playing, toggle } = useVoice(voice.id);
  return (
    <Surface kind="well" radius={29} style={styles.row}>
      <RoundButton size={46} label={playing ? 'وقف التسجيل' : 'اسمع التسجيل'} onPress={toggle}>
        {playing ? <Pause size={18} color={p.accent} fill={p.accent} /> : <Play size={18} color={p.accent} fill={p.accent} />}
      </RoundButton>
      <Txt tint={p.soft} style={{ flex: 1 }}>
        {clock(voice.seconds)}
      </Txt>
      {writing ? (
        <View style={styles.write}>
          <ActivityIndicator size="small" color={p.accent} />
          <Txt size={15}>راني نكتب</Txt>
        </View>
      ) : (
        <Tap haptic accessibilityLabel="اكتب واش قلت" style={[surfaceStyle(p, 'raisedSmall', 20), styles.write]} onPress={onWrite}>
          <Write size={16} color={p.accent} />
          <Txt size={15}>اكتبها</Txt>
        </Tap>
      )}
      <Tap accessibilityLabel="امسح التسجيل" disabled={writing} style={styles.trash} onPress={onRemove}>
        <Trash size={19} color={p.soft} />
      </Tap>
    </Surface>
  );
}

/** Asked once: the key that turns speech into text. */
function KeyForm({ onSave }: { onSave: (key: string) => void }) {
  const p = usePalette();
  const [key, setKey] = useState('');
  const ok = key.trim().length > 20;
  return (
    <View style={{ gap: 10 }}>
      <Tap accessibilityRole="link" onPress={() => Linking.openURL(KEYS_PAGE)}>
        <Txt size={14}>
          باش نكتبلك، لازم مفتاح ElevenLabs مرة وحدة برك. <Txt size={14} weight="medium" tint={p.accent}>جيبو من هنا</Txt>
        </Txt>
      </Tap>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Surface kind="well" radius={18} style={{ flex: 1 }}>
          <TextInput
            value={key}
            onChangeText={setKey}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            placeholder="الصق المفتاح هنا"
            placeholderTextColor={p.soft}
            accessibilityLabel="مفتاح ElevenLabs"
            style={[styles.key, { color: p.ink }]}
          />
        </Surface>
        <RoundButton label="احفظ المفتاح" onPress={() => ok && onSave(key)}>
          <Check size={20} color={ok ? p.accent : p.faint} strokeWidth={2.6} />
        </RoundButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 58, padding: 6, flexDirection: 'row', alignItems: 'center', gap: 10 },
  wave: { flex: 1, height: 36, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  clock: { minWidth: 46, textAlign: 'center' },
  write: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 14 },
  trash: { width: 40, height: 46, alignItems: 'center', justifyContent: 'center' },
  key: { width: '100%', height: 48, paddingHorizontal: 16, fontFamily: font.regular, fontSize: 15, textAlign: 'right', ...({ outlineStyle: 'none' } as object) },
});
