import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useHold } from '../audio/use-hold';
import type { Writing } from '../audio/listener';
import { openSettings } from '../store/reminders';
import { isWeb } from '../theme';
import { LiveVoice } from './hold-mic';
import { Check, Close } from './icons';
import { RoundButton } from './round-button';
import { onBar, PaletteContext, surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';
import { TROUBLE, WAITING } from './voice-field';

type Done = { id: string; text: string };
type Options = {
  kind: Writing;
  onQuiet: () => void;
  /** Keeps what was said. Gives where it went and what to tell the user. */
  onText: (text: string) => Done;
};

/** Hold, speak, let go: it is written and kept without another tap. */
export function useQuickVoice({ kind, onQuiet, onText }: Options) {
  const [free, setFree] = useState(false); // started without a finger on the button
  const [done, setDone] = useState<Done | null>(null);
  const hold = useHold({ kind, onQuiet, onText: (text) => setDone(onText(text)) });
  const begin = (alone: boolean) => {
    setFree(alone);
    setDone(null);
    return hold.begin();
  };
  return {
    done,
    free,
    clear: () => {
      setDone(null);
      hold.clear();
    },
    hold: { ...hold, begin: () => begin(false) },
    /** Listens until a button is tapped, for the widget's microphone. */
    beginFree: () => begin(true),
  };
}

type Props = { voice: ReturnType<typeof useQuickVoice>; bottom: number; /** Opens what was just made. */ onEdit: (id: string) => void };

/** Says what is happening to the voice, over the tab bar. */
export function QuickVoice({ voice, bottom, onEdit }: Props) {
  const page = usePalette();
  const p = onBar(page);
  const { hold, done, free, clear } = voice;
  const passing = done ?? (hold.canRetry ? null : hold.trouble); // a recording that waits to be sent does not go away
  const latest = useRef(clear);
  latest.current = clear;
  useEffect(() => {
    if (!passing) return;
    const timer = setTimeout(() => latest.current(), 7000);
    return () => clearTimeout(timer);
  }, [passing]);

  const line = (text: string, action?: string, onPress?: () => void) => (
    <>
      <Txt size={15} tint={p.ink} numberOfLines={3} style={{ flex: 1 }} accessibilityLiveRegion="polite">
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
        <LiveVoice hold={hold} />
        {free && (
          <RoundButton size={46} label="كمل التسجيل" onPress={() => hold.end()}>
            <Check size={21} color={p.accent} strokeWidth={2.6} />
          </RoundButton>
        )}
      </>
    ) : hold.writing ? (
      <>
        <ActivityIndicator size="small" color={p.accent} />
        {line('راني نكتب')}
      </>
    ) : done ? (
      line(done.text, 'بدل', () => {
        onEdit(done.id);
        clear();
      })
    ) : hold.trouble === 'refused' && !isWeb ? (
      line('الميكروفون محبوس في الهاتف.', 'شعلو', openSettings)
    ) : hold.canRetry ? (
      line(`${WAITING}${hold.trace ? `\n(${hold.trace})` : ''}`, 'عاود', hold.retry)
    ) : hold.trouble ? (
      line(`${TROUBLE[hold.trouble]}${hold.trace && !isWeb ? `\n(${hold.trace})` : ''}`)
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
    </>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 24, right: 24, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 8 },
  hint: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  action: { height: 48, justifyContent: 'center', paddingHorizontal: 8 },
});
