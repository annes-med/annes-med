import { createContext, useContext } from 'react';
import { StyleSheet, View } from 'react-native';

import { LOOKS, type Look } from '../theme';
import { surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

export const LookContext = createContext<{ look: Look; setLook: (look: Look) => void }>({ look: 'glass', setLook: () => {} });

/** Each look shown as its three colours, in the share they take: 60, 30 and 10. */
export function LookPicker() {
  const p = usePalette();
  const { look, setLook } = useContext(LookContext);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="الستايل" style={styles.row}>
      {(Object.keys(LOOKS) as Look[]).map((id) => {
        const on = id === look;
        return (
          <Tap key={id} haptic accessibilityRole="radio" aria-checked={on} accessibilityLabel={LOOKS[id].name} style={[surfaceStyle(p, on ? 'raisedSmall' : 'well', 18), styles.look]} onPress={() => setLook(id)}>
            <View style={[styles.colours, { borderColor: on ? p.ink : 'transparent' }]}>
              {LOOKS[id].colours.map((c, i) => (
                <View key={c} style={{ flex: [6, 3, 1.4][i], backgroundColor: c }} />
              ))}
            </View>
            <Txt size={11} weight={on ? 'medium' : 'regular'} tint={on ? p.ink : p.soft} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {LOOKS[id].name}
            </Txt>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  look: { flex: 1, alignItems: 'center', gap: 5, paddingVertical: 8, paddingHorizontal: 5 },
  colours: { flexDirection: 'row', alignSelf: 'stretch', height: 26, borderRadius: 13, borderWidth: 2, overflow: 'hidden' },
});
