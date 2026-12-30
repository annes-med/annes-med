import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { onBar, surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

type Props = { text: string; bottom: number; onUndo: () => void; onGone: () => void };

/** Says what was deleted and gives six seconds to bring it back. Give it a key, so each deletion starts its own time. */
export function Undo({ text, bottom, onUndo, onGone }: Props) {
  const p = onBar(usePalette());
  useEffect(() => {
    const timer = setTimeout(onGone, 6000);
    return () => clearTimeout(timer);
    // Counted once, from when it appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={[surfaceStyle(p, 'bar', 28), styles.toast, { bottom: bottom + 14 }]}>
      <Txt size={15} tint={p.ink} numberOfLines={1} style={{ flex: 1 }}>
        {text}
      </Txt>
      <Tap style={styles.undo} onPress={onUndo}>
        <Txt weight="medium" tint={p.accent}>
          رجّعها
        </Txt>
      </Tap>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', left: 24, right: 24, height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18 },
  undo: { height: 48, justifyContent: 'center', paddingHorizontal: 8 },
});
