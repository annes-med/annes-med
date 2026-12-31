import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useHold } from '../audio/use-hold';
import { PROBLEMS, useWriting } from '../audio/use-writing';
import type { Voice } from '../audio/voice-types';
import type { Writing } from '../audio/writing-rules';
import { openSettings } from '../store/reminders';
import { isWeb } from '../theme';
import { LiveVoice } from './hold-mic';
import { Check, Close } from './icons';
import { KeyForm } from './key-form';
import { RoundButton } from './round-button';
import { Sheet } from './sheet';
import { onBar, PaletteContext, surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';
import { REFUSED, TOO_SHORT } from './voice-field';

type Options = {
  kind: Writing;
  onQuiet: () => void;
  /** Keeps the recording at once, so nothing is lost if it cannot be written. Gives the id it was kept under. */
  onVoice: (voice: Voice) => string;
  /** The words arrived. Gives what to tell the user. */
  onText: (id: string, text: string, voice: Voice) => string;
};

/** Hold, speak, let go: it is written and kept without another tap. */
export function useQuickVoice({ kind, onQuiet, onVoice, onText }: Options) {
  const writing = useWriting(kind);
  const [free, setFree] = useState(false); // started without a finger on the button
  const [done, setDone] = useState<{ id: string; text: string } | null>(null);
  const words = useRef(onText);
  words.current = onText;
  const hold = useHold({
    onQuiet,
    onVoice: (voice) => {
      const id = onVoice(voice);
      writing.write(voice.id, (text) => setDone({ id, text: words.current(id, text, voice) }));
    },
  });
  const clear = () => {
    setDone(null);
    hold.clear();
    writing.clear();
  };
  return {
    writing,
    done,
    clear,
    free,
    hold: {
      ...hold,
      begin: () => {
        setFree(false);
        setDone(null);
        return hold.begin();
      },
    },
    /** Records until a button is tapped, for the widget's microphone. */
    beginFree: () => {
      setFree(true);
      setDone(null);
      return hold.begin();
    },
  };
}

type Props = { voice: ReturnType<typeof useQuickVoice>; bottom: number; /** Opens what was just made. */ onEdit: (id: string) => void };

/** Says what is happening to the voice, over the tab bar. */
export function QuickVoice({ voice, bottom, onEdit }: Props) {
  const page = usePalette();
  const p = onBar(page);
  const { hold, writing, done, free, clear } = voice;
  const passing = done?.id ?? hold.trouble ?? (writing.askKey ? null : writing.problem);
  const latest = useRef(clear);
  latest.current = clear;
  useEffect(() => {
    if (!passing) return;
    const timer = setTimeout(() => latest.current(), 7000);
    return () => clearTimeout(timer);
  }, [passing]);

  const line = (text: string, action?: string, onPress?: () => void) => (
    <>
      <Txt size={15} tint={p.ink} numberOfLines={2} style={{ flex: 1 }} accessibilityLiveRegion="polite">
        {text}
      </Txt>
      {action && (
        <Tap style={styles.action} onPress={onPress}>
          <Txt weight="medium" tint={p.accent}>
            {action}
          </Txt>
        </Tap>
      )}
    </>
  );

  const body =
    hold.startedAt !== null ? (
      <>
        {free && (
          <RoundButton size={46} label="ألغي التسجيل" onPress={() => hold.end(false)}>
            <Close size={20} color={p.soft} />
          </RoundButton>
        )}
        <LiveVoice level={hold.level} startedAt={hold.startedAt} />
        {free && (
          <RoundButton size={46} label="كمل التسجيل" onPress={() => hold.end()}>
            <Check size={21} color={p.accent} strokeWidth={2.6} />
          </RoundButton>
        )}
      </>
    ) : writing.writing ? (
      <>
        <ActivityIndicator size="small" color={p.accent} />
        {line('راني نكتب')}
      </>
    ) : done ? (
      line(done.text, 'بدل', () => {
        onEdit(done.id);
        clear();
      })
    ) : hold.trouble === 'short' ? (
      line(TOO_SHORT)
    ) : hold.trouble === 'refused' ? (
      isWeb ? line(REFUSED) : line('الميكروفون محبوس في الهاتف.', 'شعلو', openSettings)
    ) : writing.problem && !writing.askKey ? (
      line(PROBLEMS[writing.problem], writing.problem === 'network' ? 'عاود' : undefined, writing.again)
    ) : null;

  return (
    <>
      {body && (
        <PaletteContext.Provider value={p}>
          <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(140)} style={[surfaceStyle(p, 'bar', 32), styles.bar, { bottom: bottom + 14 }]}>
            {body}
          </Animated.View>
        </PaletteContext.Provider>
      )}
      {hold.startedAt !== null && !free && (
        <Animated.View pointerEvents="none" entering={FadeIn.duration(160)} style={[styles.hint, { bottom: bottom + 86 }]}>
          <View style={[surfaceStyle(p, 'bar', 17), { paddingHorizontal: 14, paddingVertical: 6 }]}>
            <Txt size={13} tint={p.soft}>
              ارفع صبعك كي تكمل، ولا جبدو بعيد باش تلغي
            </Txt>
          </View>
        </Animated.View>
      )}
      {writing.askKey && (
        <Sheet title="باش نكتبلك" onClose={clear}>
          {writing.problem === 'key' && (
            <Txt size={14} tint={page.accent}>
              {PROBLEMS.key}
            </Txt>
          )}
          <KeyForm onSave={writing.giveKey} />
        </Sheet>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 24, right: 24, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 8 },
  hint: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  action: { height: 48, justifyContent: 'center', paddingHorizontal: 8 },
});
