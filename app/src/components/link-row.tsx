import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Left } from './icons';
import { surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

/** A raised line that opens another page. */
export function LinkRow({ icon, title, note, height = 60, onPress }: { icon: ReactNode; title: string; note?: string; height?: number; onPress: () => void }) {
  const p = usePalette();
  return (
    <Tap style={[surfaceStyle(p, 'raised', 30), styles.row, { minHeight: height }]} onPress={onPress}>
      {icon}
      <View style={{ flex: 1 }}>
        <Txt weight="medium">{title}</Txt>
        {note && (
          <Txt size={14} tint={p.soft}>
            {note}
          </Txt>
        )}
      </View>
      <Left size={20} color={p.soft} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 },
});
