import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { useHold, type Hold } from '../audio/use-hold';
import type { Writing } from '../audio/listener';
import { stopVoice, useVoice } from '../audio/voice-player';
import { clock, type Voice } from '../audio/voice-types';
import { openSettings } from '../store/reminders';
import { isWeb } from '../theme';
import { HoldMic, LiveVoice } from './hold-mic';
import { Pause, Play, Trash } from './icons';
import { RoundButton } from './round-button';
import { Surface, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

export const TROUBLE: Record<NonNullable<Hold['trouble']>, string> = {
  short: 'خليك ضاغط وانت تهدر، وارفع صبعك كي تكمل.',
  refused: isWeb ? 'الميكروفون ما يخدمش هنا. افتح الرابط في Chrome واسمح للميكروفون.' : 'الميكروفون محبوس. اضغط هنا وشعلو من الإعدادات.',
  missing: isWeb ? 'هذا المتصفح ما يكتبش الصوت. افتح الرابط في Chrome.' : 'تطبيق Google ما يخدمش في الهاتف. شعلو ولا جددو، وعاود.',
  network: 'ما كاش أنترنت. شوفها وعاود قولها.',
  empty: 'ما سمعتش كلام. عاود قولها.',
  switched: 'الخدمة الذكية ما خدمتش. عاود قولها، نكتبها بـ Google.',
};

export const WAITING = 'ما قدرتش نبعث الصوت. شوف الأنترنت، صوتك مازالو.';

type Props = {
  kind: Writing;
  /** A recording from before, which can still be heard. */
  voice?: Voice;
  onRemove: () => void;
  /** What was said, as text. */
  onText: (text: string) => void;
  onBusy: (busy: boolean) => void;
  /** Silence other sounds before listening. */
  onQuiet: () => void;
};

/** Writes what is said while its button is held. */
export function VoiceField({ kind, voice, onRemove, onText, onBusy, onQuiet }: Props) {
  const p = usePalette();
  const hold = useHold({ kind, onQuiet, onText });
  const busy = hold.startedAt !== null || hold.writing;
  useEffect(() => onBusy(busy), [busy, onBusy]);
  useEffect(() => stopVoice, []);

  return (
    <>
      {voice && <Recorded voice={voice} onRemove={onRemove} />}
      <Surface kind="well" radius={29} style={styles.row}>
        <HoldMic hold={hold} label="سجل بصوتك" size={46} />
        {hold.startedAt !== null ? (
          <LiveVoice hold={hold} />
        ) : (
          <Txt size={15} tint={p.soft} style={{ flex: 1 }} numberOfLines={1}>
            {hold.writing ? 'راني نكتب' : 'اضغط واهدر، ونكتبلك'}
          </Txt>
        )}
        {hold.writing && <ActivityIndicator size="small" color={p.accent} style={{ marginHorizontal: 12 }} />}
      </Surface>
      {hold.trouble && (
        <Tap disabled={!hold.canRetry && (isWeb || hold.trouble !== 'refused')} onPress={hold.canRetry ? hold.retry : openSettings}>
          <Txt size={14} tint={p.accent}>
            {hold.canRetry ? `${WAITING} اضغط هنا ونعاود.` : TROUBLE[hold.trouble]}
            {hold.trace && !isWeb ? `\n(${hold.trace})` : ''}
          </Txt>
        </Tap>
      )}
    </>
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
      <Txt tint={p.soft} style={{ flex: 1 }}>
        {clock(voice.seconds)}
      </Txt>
      <Tap accessibilityLabel="امسح التسجيل" style={styles.trash} onPress={onRemove}>
        <Trash size={19} color={p.soft} />
      </Tap>
    </Surface>
  );
}

const styles = StyleSheet.create({
  row: { height: 58, padding: 6, flexDirection: 'row', alignItems: 'center', gap: 10 },
  trash: { width: 40, height: 46, alignItems: 'center', justifyContent: 'center' },
});
