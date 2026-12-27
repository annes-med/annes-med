import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useRecorder } from '../audio/voice';
import { stopVoice, useVoice } from '../audio/voice-player';
import { clock, type Voice } from '../audio/voice-types';
import { openSettings } from '../store/reminders';
import { isWeb } from '../theme';
import { Mic, Pause, Play, Stop, Trash } from './icons';
import { RoundButton } from './round-button';
import { Surface, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

type Props = {
  voice?: Voice;
  onChange: (voice?: Voice) => void;
  /** Start recording as soon as the field appears. */
  auto?: boolean;
  onBusy: (busy: boolean) => void;
  /** Silence other sounds before recording. */
  onQuiet: () => void;
};

/** Records one voice note, then plays or removes it. */
export function VoiceField({ voice, onChange, auto, onBusy, onQuiet }: Props) {
  const p = usePalette();
  const recorder = useRecorder();
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [refused, setRefused] = useState(false);
  const busy = useRef(false);
  const recording = startedAt !== null;

  const start = async () => {
    if (busy.current) return;
    busy.current = true;
    stopVoice();
    onQuiet();
    const ok = await recorder.start().catch(() => false);
    busy.current = false;
    setRefused(!ok);
    if (!ok) return;
    setNow(Date.now());
    setStartedAt(Date.now());
    onBusy(true);
  };

  const stop = async () => {
    if (busy.current || startedAt === null) return;
    busy.current = true;
    const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const id = await recorder.stop().catch(() => null);
    busy.current = false;
    setStartedAt(null);
    onBusy(false);
    if (id) onChange({ id, seconds });
  };

  useEffect(() => {
    if (auto) start();
    return stopVoice;
    // Only when the field first appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [recording]);

  if (voice && !recording) return <Recorded voice={voice} onRemove={() => onChange(undefined)} />;

  return (
    <View style={{ gap: 8 }}>
      <Surface kind="well" radius={29} style={styles.row}>
        <RoundButton size={46} label={recording ? 'كمل التسجيل' : 'سجل بصوتك'} onPress={recording ? stop : start}>
          {recording ? <Stop size={17} color={p.accent} fill={p.accent} /> : <Mic size={21} color={p.accent} />}
        </RoundButton>
        <Txt tint={recording ? p.ink : p.soft} style={{ flex: 1 }}>
          {recording ? 'راني نسجل، اضغط كي تكمل' : 'سجل بصوتك'}
        </Txt>
        {recording && (
          <>
            <Pulse />
            <Txt weight="medium" style={styles.clock}>
              {clock(Math.max(0, now - startedAt) / 1000)}
            </Txt>
          </>
        )}
      </Surface>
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

function Recorded({ voice, onRemove }: { voice: Voice; onRemove: () => void }) {
  const p = usePalette();
  const { playing, toggle } = useVoice(voice.id);
  return (
    <Surface kind="well" radius={29} style={styles.row}>
      <RoundButton size={46} label={playing ? 'وقف التسجيل' : 'اسمع التسجيل'} onPress={toggle}>
        {playing ? <Pause size={18} color={p.accent} fill={p.accent} /> : <Play size={18} color={p.accent} fill={p.accent} />}
      </RoundButton>
      <Txt style={{ flex: 1 }}>تسجيل صوتي</Txt>
      <Txt tint={p.soft}>{clock(voice.seconds)}</Txt>
      <Tap accessibilityLabel="امسح التسجيل" style={styles.trash} onPress={onRemove}>
        <Trash size={19} color={p.soft} />
      </Tap>
    </Surface>
  );
}

function Pulse() {
  const p = usePalette();
  const still = useReducedMotion();
  const v = useSharedValue(1);
  useEffect(() => {
    if (!still) v.value = withRepeat(withTiming(0.25, { duration: 700 }), -1, true);
  }, [v, still]);
  const style = useAnimatedStyle(() => ({ opacity: v.value }));
  return <Animated.View style={[styles.pulse, { backgroundColor: p.accent }, style]} />;
}

const styles = StyleSheet.create({
  row: { height: 58, padding: 6, flexDirection: 'row', alignItems: 'center', gap: 12 },
  clock: { minWidth: 52, textAlign: 'center' },
  pulse: { width: 10, height: 10, borderRadius: 5 },
  trash: { width: 44, height: 46, alignItems: 'center', justifyContent: 'center' },
});
