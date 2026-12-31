import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useHold } from '../audio/use-hold';
import { PROBLEMS, useWriting } from '../audio/use-writing';
import { stopVoice, useVoice } from '../audio/voice-player';
import { clock, type Voice } from '../audio/voice-types';
import type { Writing } from '../audio/writing-rules';
import { openSettings } from '../store/reminders';
import { isWeb } from '../theme';
import { HoldMic, LiveVoice } from './hold-mic';
import { Pause, Play, Trash } from './icons';
import { KeyForm } from './key-form';
import { RoundButton } from './round-button';
import { Surface, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

export const REFUSED = isWeb ? 'الميكروفون ما يخدمش هنا. افتح الرابط في Chrome واسمح للميكروفون.' : 'الميكروفون محبوس. اضغط هنا وشعلو من الإعدادات.';
export const TOO_SHORT = 'خليك ضاغط وانت تهدر، وارفع صبعك كي تكمل.';

type Props = {
  kind: Writing;
  voice?: Voice;
  onChange: (voice?: Voice) => void;
  /** What was said, as text. */
  onText: (text: string) => void;
  /** The recording has no words yet, so they are written as soon as it is opened. */
  unwritten?: boolean;
  onBusy: (busy: boolean) => void;
  /** Silence other sounds before recording. */
  onQuiet: () => void;
};

/** Records one voice note while its button is held, writes down what it says, then plays or removes it. */
export function VoiceField({ kind, voice, onChange, onText, unwritten, onBusy, onQuiet }: Props) {
  const p = usePalette();
  const writing = useWriting(kind);
  const hold = useHold({
    onQuiet,
    onVoice: (made) => {
      onChange(made);
      writing.write(made.id, onText);
    },
  });
  const busy = hold.startedAt !== null || writing.writing;
  useEffect(() => onBusy(busy), [busy, onBusy]);

  useEffect(() => {
    if (voice && unwritten) writing.write(voice.id, onText);
    return stopVoice;
    // Only when the field first appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={{ gap: 10 }}>
      {voice ? (
        <Recorded
          voice={voice}
          writing={writing.writing}
          onRemove={() => {
            writing.clear();
            onChange(undefined);
          }}
        />
      ) : (
        <Surface kind="well" radius={29} style={styles.row}>
          <HoldMic hold={hold} label="سجل بصوتك" size={46} />
          {hold.startedAt !== null ? (
            <LiveVoice level={hold.level} startedAt={hold.startedAt} />
          ) : (
            <Txt size={15} tint={p.soft} style={{ flex: 1 }} numberOfLines={1}>
              اضغط واهدر، ونكتبلك
            </Txt>
          )}
        </Surface>
      )}
      {writing.problem && (
        <Tap disabled={writing.problem === 'key' || writing.problem === 'empty'} onPress={writing.again}>
          <Txt size={14} tint={p.accent}>
            {PROBLEMS[writing.problem]}
            {writing.problem === 'network' && ' اضغط هنا ونعاود.'}
          </Txt>
        </Tap>
      )}
      {writing.askKey && <KeyForm onSave={writing.giveKey} />}
      {hold.trouble && (
        <Tap disabled={isWeb || hold.trouble === 'short'} onPress={openSettings}>
          <Txt size={14} tint={p.accent}>
            {hold.trouble === 'short' ? TOO_SHORT : REFUSED}
          </Txt>
        </Tap>
      )}
    </View>
  );
}

function Recorded({ voice, writing, onRemove }: { voice: Voice; writing: boolean; onRemove: () => void }) {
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
      {writing && (
        <View style={styles.writing}>
          <ActivityIndicator size="small" color={p.accent} />
          <Txt size={15}>راني نكتب</Txt>
        </View>
      )}
      <Tap accessibilityLabel="امسح التسجيل" style={styles.trash} onPress={onRemove}>
        <Trash size={19} color={p.soft} />
      </Tap>
    </Surface>
  );
}

const styles = StyleSheet.create({
  row: { height: 58, padding: 6, flexDirection: 'row', alignItems: 'center', gap: 10 },
  writing: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 8 },
  trash: { width: 40, height: 46, alignItems: 'center', justifyContent: 'center' },
});
