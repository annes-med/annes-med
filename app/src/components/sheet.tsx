import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_WIDTH } from '../theme';
import { usePalette } from './surface';
import { Txt } from './txt';

type Props = { title: string; note?: string; /** Beside the title. */ side?: ReactNode; onClose: () => void; children: ReactNode };

/** A panel that slides up from the bottom; a tap outside closes it. */
export function Sheet({ title, note, side, onClose, children }: Props) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.wrap, { paddingTop: insets.top + 20 }]}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="غلق" onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 24, backgroundColor: p.sheet, boxShadow: p.raised }]}>
          <View style={styles.head}>
            <View style={{ flexShrink: 1 }}>
              <Txt size={22} weight="medium" accessibilityRole="header">
                {title}
              </Txt>
              {note && (
                <Txt size={14} tint={p.soft}>
                  {note}
                </Txt>
              )}
            </View>
            {side}
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(6,3,26,0.6)' },
  sheet: { flexShrink: 1, width: '100%', maxWidth: MAX_WIDTH, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, gap: 18 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
});
